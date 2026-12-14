import os, time, subprocess, glob, re, random
from youtube_transcript_api import YouTubeTranscriptApi
api = YouTubeTranscriptApi()
ids=[l.rstrip("\n").split("\t") for l in open("data/videos.tsv")]
def vtt_to_text(path):
    out=[];last=None
    for line in open(path, encoding="utf-8"):
        line=line.strip()
        if not line or "-->" in line or line.startswith(("WEBVTT","Kind:","Language:")) or line.isdigit(): continue
        line=re.sub(r"<[^>]+>","",line)
        if line!=last: out.append(line); last=line
    return " ".join(out)
backoff=60
while True:
    missing=[(v,t) for v,t,_ in ids if not os.path.exists(f"data/transcripts/{v}.txt")]
    print(time.strftime("%H:%M:%S"),"missing",len(missing),flush=True)
    if not missing: break
    for vid,title in missing:
        got=False
        try:
            t=api.fetch(vid, languages=["en","en-US","en-GB"])
            text=" ".join(s.text.replace("\n"," ") for s in t); got=True
        except Exception as e:
            print(" api fail",vid,type(e).__name__,flush=True)
            r=subprocess.run([".venv/bin/yt-dlp","--skip-download","--write-auto-subs","--write-subs","--sub-langs","en","--sub-format","vtt","--impersonate","chrome","-o",f"data/subs/%(id)s.%(ext)s",f"https://www.youtube.com/watch?v={vid}"],capture_output=True,text=True)
            f=glob.glob(f"data/subs/{vid}*.vtt")
            if f: text=vtt_to_text(f[0]); got=bool(text)
            else: print(" ytdlp fail",vid,r.stderr.strip().splitlines()[-1][:100] if r.stderr.strip() else "",flush=True)
        if got:
            open(f"data/transcripts/{vid}.txt","w").write(f"# {title}\n{text}\n")
            print(" ok",vid,flush=True); backoff=60; time.sleep(random.uniform(4,9))
        else:
            print(" sleeping",backoff,flush=True); time.sleep(backoff); backoff=min(backoff*2,900)
