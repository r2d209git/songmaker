import sherpa_onnx, soundfile as sf, sys, numpy as np, time
D='/tmp/dl/sx/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/'
c=sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(supertonic=sherpa_onnx.OfflineTtsSupertonicModelConfig(duration_predictor=D+'duration_predictor.int8.onnx',text_encoder=D+'text_encoder.int8.onnx',vector_estimator=D+'vector_estimator.int8.onnx',vocoder=D+'vocoder.int8.onnx',tts_json=D+'tts.json',unicode_indexer=D+'unicode_indexer.bin',voice_style=D+'voice.bin'),num_threads=4))
T=sherpa_onnx.OfflineTts(c)
def say(text,sid=0,speed=1.0,steps=12):
    g=sherpa_onnx.GenerationConfig(); g.sid=sid; g.speed=speed; g.num_steps=steps; g.extra={'lang':'ko'}
    a=T.generate(text,g); return np.array(a.samples,np.float32),a.sample_rate
if __name__=='__main__':
    print(T.num_speakers,T.sample_rate)
    for s in range(T.num_speakers):
        t=time.time(); x,sr=say('오늘도 네 생각에 잠 못 이루네, 한강 위로 불빛이 번져.',s); sf.write(f'read_{s}.wav',x,sr); print(s,len(x)/sr,time.time()-t)
