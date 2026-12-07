"""MongoDB Atlas / PyMongo persistence layer with graceful fallback."""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from bson.errors import InvalidId
from pymongo import DESCENDING, MongoClient
from pymongo.errors import PyMongoError

from config import Config

logger = logging.getLogger(__name__)


class MongoManager:
    """Manages MongoDB connection and prediction history CRUD operations."""

    def __init__(self) -> None:
        self._client: MongoClient | None = None
        self._collection = None

    def _get_collection(self):
        """Lazily initialize MongoDB client and return the predictions collection."""
        if not Config.MONGO_URI:
            return None

        if self._client is None:
            try:
                self._client = MongoClient(
                    Config.MONGO_URI,
                    serverSelectionTimeoutMS=3000,
                    connectTimeoutMS=3000,
                )
                # Verify connectivity
                self._client.admin.command("ping")
                db = self._client[Config.MONGO_DB_NAME]
                self._collection = db["predictions"]
            except PyMongoError as exc:
                logger.warning("MongoDB connection unavailable: %s", exc)
                self._client = None
                self._collection = None
                return None

        return self._collection

    def check_status(self) -> dict[str, Any]:
        """Return database availability status."""
        if not Config.MONGO_URI:
            return {"connected": False, "reason": "MONGO_URI not configured"}
        try:
            col = self._get_collection()
            if col is None:
                return {"connected": False, "reason": "Unable to reach MongoDB server"}
            self._client.admin.command("ping")
            return {"connected": True, "database": Config.MONGO_DB_NAME}
        except PyMongoError as exc:
            self._client = None
            self._collection = None
            return {"connected": False, "reason": str(exc)}

    def save_prediction(self, record: dict[str, Any]) -> dict[str, Any]:
        """Insert a prediction document and return saved status + id."""
        col = self._get_collection()
        if col is None:
            return {"saved": False, "id": None, "reason": "MongoDB unavailable"}

        doc = {
            **record,
            "created_at": datetime.now(timezone.utc),
        }
        try:
            res = col.insert_one(doc)
            return {"saved": True, "id": str(res.inserted_id)}
        except PyMongoError as exc:
            logger.warning("Failed to save prediction to MongoDB: %s", exc)
            return {"saved": False, "id": None, "reason": str(exc)}

    def get_history(self, limit: int = 50) -> dict[str, Any]:
        """Fetch recent prediction history and user-generated summary stats."""
        col = self._get_collection()
        if col is None:
            return {
                "db_available": False,
                "items": [],
                "stats": {
                    "total_predictions": 0,
                    "avg_predicted_price_lakhs": None,
                    "top_localities": [],
                },
                "message": "MongoDB is not configured or unavailable. Predictions still work normally.",
            }

        try:
            cursor = col.find().sort("created_at", DESCENDING).limit(limit)
            items = []
            for doc in cursor:
                items.append(self._serialize_doc(doc))

            total_count = col.count_documents({})
            avg_price = None
            top_localities: list[dict[str, Any]] = []

            if total_count > 0:
                agg_avg = list(
                    col.aggregate(
                        [{"$group": {"_id": None, "avgPrice": {"$avg": "$predicted_price_lakhs"}}}]
                    )
                )
                if agg_avg:
                    avg_price = round(float(agg_avg[0]["avgPrice"]), 2)

                agg_locs = list(
                    col.aggregate(
                        [
                            {
                                "$group": {
                                    "_id": "$input.location",
                                    "count": {"$sum": 1},
                                    "avg_price_lakhs": {"$avg": "$predicted_price_lakhs"},
                                }
                            },
                            {"$sort": {"count": -1}},
                            {"$limit": 5},
                        ]
                    )
                )
                top_localities = [
                    {
                        "location": row["_id"],
                        "count": int(row["count"]),
                        "avg_price_lakhs": round(float(row["avg_price_lakhs"]), 2),
                    }
                    for row in agg_locs
                    if row.get("_id")
                ]

            return {
                "db_available": True,
                "items": items,
                "stats": {
                    "total_predictions": int(total_count),
                    "avg_predicted_price_lakhs": avg_price,
                    "top_localities": top_localities,
                },
            }
        except PyMongoError as exc:
            logger.warning("Failed to fetch prediction history: %s", exc)
            return {
                "db_available": False,
                "items": [],
                "stats": {
                    "total_predictions": 0,
                    "avg_predicted_price_lakhs": None,
                    "top_localities": [],
                },
                "message": f"Database error: {exc}",
            }

    def delete_prediction(self, record_id: str) -> dict[str, Any]:
        """Delete a prediction record by ObjectId string."""
        col = self._get_collection()
        if col is None:
            return {"db_available": False, "deleted": False, "status_code": 503, "error": "MongoDB unavailable"}

        try:
            oid = ObjectId(record_id)
        except InvalidId:
            return {"db_available": True, "deleted": False, "status_code": 400, "error": "Invalid prediction ID format"}

        try:
            res = col.delete_one({"_id": oid})
            if res.deleted_count == 0:
                return {"db_available": True, "deleted": False, "status_code": 404, "error": "Prediction record not found"}
            return {"db_available": True, "deleted": True, "status_code": 200}
        except PyMongoError as exc:
            logger.warning("Failed to delete prediction %s: %s", record_id, exc)
            return {"db_available": False, "deleted": False, "status_code": 500, "error": str(exc)}

    @staticmethod
    def _serialize_doc(doc: dict[str, Any]) -> dict[str, Any]:
        created_at = doc.get("created_at")
        if isinstance(created_at, datetime):
            created_str = created_at.isoformat()
        else:
            created_str = str(created_at) if created_at else doc.get("timestamp", "")

        return {
            "id": str(doc["_id"]),
            "input": doc.get("input", {}),
            "predicted_price_lakhs": doc.get("predicted_price_lakhs"),
            "predicted_price_inr": doc.get("predicted_price_inr"),
            "price_per_sqft": doc.get("price_per_sqft"),
            "formatted_price": doc.get("formatted_price"),
            "model_used": doc.get("model_used"),
            "timestamp": doc.get("timestamp") or created_str,
        }


mongo_manager = MongoManager()
