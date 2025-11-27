# placeholder apps.py
import os

try:
	from django.apps import AppConfig
except Exception:
	# Django may not be installed in this environment (editor/CI); define a minimal fallback
	class AppConfig:  # type: ignore
		pass


class TasksConfig(AppConfig):
	default_auto_field = 'django.db.models.BigAutoField'
	name = 'tasks'

	def ready(self):
		"""Connect to MongoDB using mongoengine when the Django app starts.

		This method is defensive: optional dependencies (mongoengine, dotenv)
		are imported at runtime and any errors are caught to avoid crashing
		management commands or editor type-checking.
		"""
		try:
			import mongoengine  # optional
			try:
				from dotenv import load_dotenv
			except Exception:
				load_dotenv = None

			if load_dotenv:
				load_dotenv()

			MONGO_HOST = os.environ.get('MONGO_HOST')
			MONGO_DB = os.environ.get('MONGO_DB', 'task_analyzer')
			if MONGO_HOST:
				mongoengine.connect(db=MONGO_DB, host=MONGO_HOST)
			else:
				mongoengine.connect(db=MONGO_DB)
		except Exception as e:
			# Do not crash app on import during some management commands
			print('MongoEngine connection error (ignored here):', e)