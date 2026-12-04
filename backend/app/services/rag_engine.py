"""Smart Lane (Async): ChromaDB + all-MiniLM-L6-v2 RAG engine with BOCW Act 1996 & OSHA 1926."""
from __future__ import annotations
import asyncio
import json
import logging
import re
from typing import Any, Dict, List, Optional
from app.config import settings
from app.database import SessionLocal
from app.models import Alert
from app.ws_manager import ws_manager

logger = logging.getLogger("siteguard.rag")


class ComplianceRAGEngine:
    def __init__(self) -> None:
        self.rules: List[Dict[str, Any]] = []
        self._collection = None
        self._embedder = None
        self._queue: Optional[asyncio.Queue] = None
        self._worker_task: Optional[asyncio.Task] = None
        self._load_rulebooks()

    def _load_rulebooks(self) -> None:
        self.rules = []
        for fname in ("bocw_act_1996.json", "osha_1926.json"):
            fpath = settings.rulebooks_dir / fname
            if fpath.exists():
                with open(fpath, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    if isinstance(data, list):
                        self.rules.extend(data)
        logger.info("Loaded %d statutory clauses from BOCW 1996 & OSHA 1926", len(self.rules))

    def init_vector_store(self) -> None:
        if self._collection is not None:
            return
        try:
            import chromadb  # type: ignore
            from sentence_transformers import SentenceTransformer  # type: ignore

            self._embedder = SentenceTransformer("all-MiniLM-L6-v2")
            client = chromadb.PersistentClient(path=str(settings.chroma_dir))
            self._collection = client.get_or_create_collection(name="siteguard_compliance_rules")

            if self._collection.count() == 0 and self.rules:
                docs = [
                    f"{r['code']} | {r['title']} | {' '.join(r.get('hazard_types', []))} | {r['summary']} | Action: {r['action']}"
                    for r in self.rules
                ]
                embeddings = self._embedder.encode(docs).tolist()
                self._collection.add(
                    ids=[r["id"] for r in self.rules],
                    documents=docs,
                    embeddings=embeddings,
                    metadatas=[
                        {
                            "code": r["code"],
                            "title": r["title"],
                            "summary": r["summary"],
                            "action": r["action"],
                        }
                        for r in self.rules
                    ],
                )
                logger.info("Indexed %d statutory clauses into ChromaDB", len(self.rules))
        except Exception as exc:
            logger.warning("ChromaDB/SentenceTransformers offline lexical fallback active: %s", exc)
            self._collection = None
            self._embedder = None

    def retrieve(self, query: str, top_k: int = 3) -> List[Dict[str, Any]]:
        if self._collection is not None and self._embedder is not None:
            try:
                q_emb = self._embedder.encode([query]).tolist()
                res = self._collection.query(query_embeddings=q_emb, n_results=min(top_k, len(self.rules)))
                ids = res.get("ids", [[]])[0]
                metas = res.get("metadatas", [[]])[0]
                dists = res.get("distances", [[]])[0]
                out = []
                for rid, meta, dist in zip(ids, metas, dists):
                    out.append({
                        "id": rid,
                        "code": meta.get("code", ""),
                        "title": meta.get("title", ""),
                        "summary": meta.get("summary", ""),
                        "action": meta.get("action", ""),
                        "score": round(max(0.0, 1.0 - float(dist) / 2.0), 3),
                    })
                if out:
                    return out
            except Exception:
                pass

        tokens = set(re.findall(r"[a-z0-9]+", query.lower()))
        scored = []
        for r in self.rules:
            haystack = " ".join([
                r.get("code", ""),
                r.get("title", ""),
                r.get("summary", ""),
                r.get("action", ""),
                " ".join(r.get("hazard_types", [])),
            ]).lower()
            h_tokens = set(re.findall(r"[a-z0-9]+", haystack))
            overlap = len(tokens & h_tokens)
            bonus = sum(2 for t in tokens if len(t) > 3 and t in haystack)
            scored.append((overlap + bonus, r))
        scored.sort(key=lambda item: item[0], reverse=True)
        top = [r for s, r in scored[:top_k] if s > 0] or self.rules[:top_k]
        return [
            {
                "id": r["id"],
                "code": r["code"],
                "title": r["title"],
                "summary": r["summary"],
                "action": r["action"],
                "score": round(max(0.45, 0.94 - idx * 0.09), 2),
            }
            for idx, r in enumerate(top)
        ]

    async def _call_llm(self, question: str, citations: List[Dict[str, Any]], zone: Optional[str] = None) -> str:
        provider = (settings.LLM_PROVIDER or "mock").lower()
        primary = citations[0] if citations else None

        if provider == "ollama":
            try:
                import httpx
                context = "\n".join(f"- [{c['code']}] {c['title']}: {c['summary']} Action: {c['action']}" for c in citations)
                prompt = (
                    "You are SiteGuard AI, a construction safety compliance assistant. "
                    "Answer concisely citing BOCW Act 1996 / OSHA 1926.\n\n"
                    f"Rules:\n{context}\n\nQuestion: {question}\nZone: {zone or 'General Site'}"
                )
                async with httpx.AsyncClient(timeout=15.0) as client:
                    resp = await client.post(
                        f"{settings.OLLAMA_BASE_URL.rstrip('/')}/api/generate",
                        json={"model": settings.LLM_MODEL, "prompt": prompt, "stream": False},
                    )
                    if resp.status_code == 200:
                        return resp.json().get("response", "").strip()
            except Exception as exc:
                logger.warning("Ollama call failed (%s); falling back to mock synthesizer", exc)

        if not primary:
            return "No matching statutory rule found. Follow site SOP and consult the Site Safety Officer."

        zone_prefix = f"For {zone}, " if zone else ""
        secondary = f" Cross-referenced with {citations[1]['code']}." if len(citations) > 1 else ""
        return (
            f"{zone_prefix}under {primary['code']} ({primary['title']}): {primary['summary']} "
            f"Recommended Action: {primary['action']}{secondary}"
        )

    async def ask(self, question: str, zone: Optional[str] = None) -> Dict[str, Any]:
        citations = self.retrieve(question, top_k=3)
        answer = await self._call_llm(question, citations, zone=zone)
        return {
            "question": question,
            "answer": answer,
            "provider": settings.LLM_PROVIDER or "mock",
            "citations": citations,
        }

    def start_worker(self) -> None:
        if self._worker_task is None or self._worker_task.done():
            self._queue = asyncio.Queue()
            self._worker_task = asyncio.create_task(self._enrichment_loop())
            logger.info("Smart Lane RAG enrichment worker started")

    async def stop_worker(self) -> None:
        if self._worker_task and not self._worker_task.done():
            self._worker_task.cancel()
            try:
                await self._worker_task
            except asyncio.CancelledError:
                pass

    def enqueue_alert(self, alert_id: int) -> None:
        if self._queue is not None:
            try:
                self._queue.put_nowait(alert_id)
            except Exception:
                pass

    async def _enrichment_loop(self) -> None:
        assert self._queue is not None
        while True:
            alert_id = await self._queue.get()
            try:
                await self._enrich_alert(alert_id)
            except Exception as exc:
                logger.error("Smart Lane enrichment error for alert #%s: %s", alert_id, exc)
            finally:
                self._queue.task_done()

    async def _enrich_alert(self, alert_id: int) -> None:
        db = SessionLocal()
        try:
            alert = db.query(Alert).filter(Alert.id == alert_id).first()
            if not alert:
                return
            citations = self.retrieve(f"{alert.alert_type} {alert.title} {alert.zone}", top_k=2)
            if not citations:
                return
            primary = citations[0]
            alert.legal_clause = primary["code"]
            alert.legal_explanation = primary["summary"]
            alert.recommended_action = primary["action"]
            db.commit()
            db.refresh(alert)

            await ws_manager.broadcast(
                "alert_updated",
                {
                    "id": alert.id,
                    "alert_type": alert.alert_type,
                    "severity": alert.severity,
                    "title": alert.title,
                    "zone": alert.zone,
                    "legal_clause": alert.legal_clause,
                    "legal_explanation": alert.legal_explanation,
                    "recommended_action": alert.recommended_action,
                    "audio_url": alert.audio_url,
                    "acknowledged": alert.acknowledged,
                },
            )
        finally:
            db.close()


rag_engine = ComplianceRAGEngine()
