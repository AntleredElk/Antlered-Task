"""Exercise deletion on an isolated store, including concurrent writes."""
import os, tempfile
from pathlib import Path

def expect_rejection(f):
    try:
        f()
    except ValueError:
        return
    raise AssertionError('unsafe operation was accepted')

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as folder:
        root=Path(folder)
        os.environ.update(RELAY_DATA=str(root),RELAY_NOTES=str(root/'notes'),RELAY_PERMISSIONS='off')
        import server as s,replica as r,relay_api as api
        first=s.create_vault({'name':'Other','features':['notes']})['id']
        other=s.vault_paths(first)[1]/'keep.md'
        other.write_text('unrelated')
        protected=s.ROOT/'Deep'/'Child'
        protected.mkdir(parents=True)
        note=protected/'Test.md'
        note.write_bytes(b'---\r\nuuid: xyz\r\n---\r\nKeep safe')
        keep=protected/'unrelated.txt'
        keep.write_text('unchanged')
        path='Deep/Child/Test.md'
        args={'kind':'note','query':'Keep safe'}
        def total():return api.call(s,'search',args,['note.read'])['total']
        r.push(s,dict(key="work",**r.snapshot(s,"work")))
        assert total()==1
        current=r.snapshot(s,'work')
        current['data']['db']['bookTrash']=[{'name':'Deep','paths':[path]}]
        old=r.push(s,dict(key='work',**current))
        assert total()==0 and note.exists()
        old['data']['notes'].pop(path)
        old['data']['db']['bookTrash']=[]
        payload=dict(key='work',purge=[path],**old)
        note.write_text('concurrent change')
        expect_rejection(lambda:r.push(s,payload))
        assert note.read_text()=='concurrent change'
        payload['rev']=r.snapshot(s,'work')['rev']
        expect_rejection(lambda:r.push(s,dict(payload,purge=[])))
        stale=r.snapshot(s,'work')
        r.push(s,payload)
        expect_rejection(lambda:r.push(s,dict(key='work',**stale)))
        assert not note.exists() and keep.read_text()=='unchanged' and other.read_text()=='unrelated'
        for key in ('work',first):
            expect_rejection(lambda:s.create_vault(dict(id=key,action='purge')))
        s.create_vault(dict(id=first,action='delete'))
        s.create_vault(dict(id=first,action='purge'))
        assert not other.exists() and not s.vaults() and keep.exists()
        print('Trash search visibility, stale devices, nested files and custom vault isolation passed')
