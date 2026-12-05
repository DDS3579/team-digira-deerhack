"""
Bounded offline queue for readings that could not be delivered.

Keeps sequence order, drops the oldest entry when full, and counts drops so
nothing disappears silently. Stored as plain dicts (the JSON payload that was
not accepted by the server).
"""


class OfflineBuffer:
    def __init__(self, limit):
        self._limit = int(limit)
        if self._limit < 1:
            self._limit = 1
        self._items = []
        self._dropped = 0

    def push(self, payload):
        if len(self._items) >= self._limit:
            self._items.pop(0)
            self._dropped += 1
        self._items.append(payload)

    def peek(self):
        if not self._items:
            return None
        return self._items[0]

    def pop(self):
        if not self._items:
            return None
        return self._items.pop(0)

    def empty(self):
        return len(self._items) == 0

    def size(self):
        return len(self._items)

    def dropped(self):
        return self._dropped
