import sys, os, time, json
from youtube_transcript_api import YouTubeTranscriptApi
api = YouTubeTranscriptApi()
os.makedirs("data/transcripts", exist_ok=True)
ok=fail=0
for line in open("data/videos.tsv"):
    vid, title, dur = line.rstrip("\n").split("\t")
    out=f"data/transcripts/{vid}.txt"
    if os.path.exists(out) and os.path.getsize(out)>0: ok+=1; continue
    for attempt in range(3):
        try:
            t = api.fetch(vid, languages=["en","en-US","en-GB"])
            text=" ".join(s.text.replace("\n"," ") for s in t)
            open(out,"w").write(f"# {title}\n{text}\n"); ok+=1; break
        except Exception as e:
            err=type(e).__name__
            if attempt==2: fail+=1; print("FAIL",vid,err,str(e)[:120].replace("\n"," "),flush=True)
            time.sleep(3*(attempt+1))
    time.sleep(0.8)
print("ok",ok,"fail",fail)
