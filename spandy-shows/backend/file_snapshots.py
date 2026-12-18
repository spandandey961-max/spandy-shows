"""Bounded observations of bytes visible on disk, without flushing user streams."""
import base64
import os
import stat
from pathlib import Path

class FileSnapshots:
    def __init__(self,folder):
        self.folder=Path(folder);self.cache={};self.directories={}
        self.folders=[(str(self.folder),''),(str(self.folder/'files'),'files/')]
    def capture(self):
        result=[];cache={}
        for index,(folder,prefix) in enumerate(self.folders):
            try:
                info=os.stat(folder,follow_symlinks=False)
                if not stat.S_ISDIR(info.st_mode) or getattr(info,'st_file_attributes',0)&0x400:
                    if index==0:return []
                    continue
                stamp=(info.st_mtime_ns,info.st_ctime_ns,info.st_ino)
                saved=self.directories.get(folder)
                if not saved or saved[0]!=stamp:
                    with os.scandir(folder) as entries:
                        paths=sorted((entry.path,prefix+entry.name) for entry in entries if entry.is_file(follow_symlinks=False) and len(prefix+entry.name)<=256)
                    self.directories[folder]=(stamp,paths)
                else:paths=saved[1]
            except OSError:
                self.directories.pop(folder,None)
                if index==0:return []
                continue
            for path,name in paths:
                if len(result)>=8:break
                try:
                    info=os.stat(path,follow_symlinks=False)
                    if not stat.S_ISREG(info.st_mode) or info.st_nlink!=1:continue
                    stamp=(info.st_size,info.st_mtime_ns,info.st_ctime_ns,info.st_ino)
                    old=self.cache.get(name)
                    if old and old[0]==stamp:record=old[1]
                    else:
                        with open(path,'rb') as stream:data=stream.read(8192)
                        record={'name':name,'data':base64.b64encode(data).decode('ascii'),'size':info.st_size,'truncated':info.st_size>8192}
                    cache[name]=(stamp,record);result.append(record)
                except OSError:continue  # A program may remove or rename files between stops.
        self.cache=cache
        return result
