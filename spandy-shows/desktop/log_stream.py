"""Bounded text stream for the desktop service's stdout/stderr."""
import io
import logging
from logging.handlers import RotatingFileHandler

class RotatingStream(io.TextIOBase):
    def __init__(self,path):
        self.handler=RotatingFileHandler(path,maxBytes=1024*1024,backupCount=2,encoding='utf-8')
    def writable(self):return True
    def write(self,text):
        if text and text.strip():
            self.handler.emit(logging.LogRecord('spandy.backend',logging.INFO,'',0,text.rstrip()[:8192],(),None))
        return len(text)
    def flush(self):
        if hasattr(self,'handler'):self.handler.flush()
