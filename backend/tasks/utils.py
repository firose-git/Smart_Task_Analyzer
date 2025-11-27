# placeholder utils.py
from datetime import datetime
try:
	from dateutil import parser
except Exception:
	parser = None


def parse_date(value):
	if not value:
		return None
	if isinstance(value, (datetime,)):
		return value.date()

	if parser:
		try:
			return parser.isoparse(value).date()
		except Exception:
			pass

	try:
		return datetime.strptime(value, '%Y-%m-%d').date()
	except Exception:
		return None