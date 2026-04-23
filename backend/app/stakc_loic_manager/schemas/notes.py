from pydantic import BaseModel


class NoteReq(BaseModel):
    entity_type: str
    entity_id: str
    note_text: str
    note_type: str = "GENERAL"
