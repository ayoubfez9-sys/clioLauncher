import sherpa_onnx,soundfile as sf,sys,numpy as np
from scipy.signal import resample_poly
d='/home/claude/tts/sherpa-onnx-whisper-small/small-'
r=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d+'encoder.int8.onnx',decoder=d+'decoder.int8.onnx',tokens=d+'tokens.txt',language='fr',task='transcribe',num_threads=1)
for f in sys.argv[1:]:
    x,sr=sf.read(f); x=resample_poly(x,2,3) if sr==24000 else x; o=[]
    for i in range(0,len(x),16000*28): s=r.create_stream(); s.accept_waveform(16000,x[i:i+16000*28].astype(np.float32)); r.decode_stream(s); o.append(s.result.text)
    print(f.split('/')[-1],'→',' '.join(o))
