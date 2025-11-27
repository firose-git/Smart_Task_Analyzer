# placeholder models.py
try:
	import mongoengine as me
except Exception:
	me = None


if me:
	class TaskDoc(me.Document):
		meta = {'collection': 'tasks'}
		task_id = me.StringField(required=False)  # optional id provided by client
		title = me.StringField(required=True)
		due_date = me.DateField()
		estimated_hours = me.FloatField(default=0.0)
		importance = me.IntField(default=5, min_value=1, max_value=10)
		dependencies = me.ListField(me.StringField(), default=list)  # list of task_id strings
		created_at = me.DateTimeField()
		updated_at = me.DateTimeField()

		def to_dict(self):
			return {
				'task_id': self.task_id,
				'title': self.title,
				'due_date': self.due_date.isoformat() if self.due_date else None,
				'estimated_hours': self.estimated_hours,
				'importance': self.importance,
				'dependencies': self.dependencies,
			}

else:
	# Fallback plain-Python representation when mongoengine is unavailable
	from dataclasses import dataclass, field
	from typing import List, Optional
	from datetime import datetime


	@dataclass
	class TaskDoc:
		task_id: Optional[str] = None
		title: str = ''
		due_date: Optional[datetime] = None
		estimated_hours: float = 0.0
		importance: int = 5
		dependencies: List[str] = field(default_factory=list)
		created_at: Optional[datetime] = None
		updated_at: Optional[datetime] = None

		def to_dict(self):
			return {
				'task_id': self.task_id,
				'title': self.title,
				'due_date': self.due_date.isoformat() if self.due_date else None,
				'estimated_hours': self.estimated_hours,
				'importance': self.importance,
				'dependencies': self.dependencies,
			}