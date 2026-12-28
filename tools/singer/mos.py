import torch,torch.nn.functional as F,numpy as np,sys
from asr import rd
s=torch.load('/tmp/dl/sm.pth',map_location='cpu',weights_only=True); P='ssl_model.ssl_model.upstream.model.'; W={k[len(P):]:v for k,v in s.items() if k.startswith(P)}; torch.set_num_threads(4)
g,v=W['encoder.pos_conv.0.weight_g'],W['encoder.pos_conv.0.weight_v']; PW=v*(g/v.norm(dim=(0,1),keepdim=True))
def ln(x,k): return F.layer_norm(x,(x.shape[-1],),W[k+'.weight'],W[k+'.bias'])
@torch.no_grad()
def mos(x16):
    x=torch.tensor(np.asarray(x16,np.float32))[None]; x=F.layer_norm(x,x.shape[1:]); h=x[None]
    for i,st in enumerate([5,2,2,2,2,2,2]):
        h=F.conv1d(h,W[f'feature_extractor.conv_layers.{i}.0.weight'],W[f'feature_extractor.conv_layers.{i}.0.bias'],stride=st); h=F.gelu(ln(h.transpose(1,2),f'feature_extractor.conv_layers.{i}.2.1').transpose(1,2))
    h=ln(h.transpose(1,2),'layer_norm'); h=F.linear(h,W['post_extract_proj.weight'],W['post_extract_proj.bias'])
    p=F.conv1d(h.transpose(1,2),PW,W['encoder.pos_conv.0.bias'],padding=64,groups=16)[:,:,:-1]; h=h+F.gelu(p).transpose(1,2)
    for i in range(24):
        k=f'encoder.layers.{i}.'; q=ln(h,k+'self_attn_layer_norm'); a={z:F.linear(q,W[k+f'self_attn.{z}_proj.weight'],W[k+f'self_attn.{z}_proj.bias']).view(1,-1,16,64).transpose(1,2) for z in 'qkv'}
        o=F.scaled_dot_product_attention(a['q'],a['k'],a['v']).transpose(1,2).reshape(1,-1,1024); h=h+F.linear(o,W[k+'self_attn.out_proj.weight'],W[k+'self_attn.out_proj.bias']); q=ln(h,k+'final_layer_norm'); h=h+F.linear(F.gelu(F.linear(q,W[k+'fc1.weight'],W[k+'fc1.bias'])),W[k+'fc2.weight'],W[k+'fc2.bias'])
    h=ln(h,'encoder.layer_norm'); d=s['domain_emb.weight'][1][None,None].expand(1,h.shape[1],-1); z=torch.cat([h,d],-1); z=F.linear(F.relu(F.linear(z,s['decoder.net.0.weight'],s['decoder.net.0.bias'])),s['decoder.net.3.weight'],s['decoder.net.3.bias']); return float((torch.tanh(z)*2+3).mean())
if __name__=='__main__':
    for n in sys.argv[1:]: a=[mos(rd(f'{n}_{i}.wav')) for i in range(4)]; print(f'{n:9s} {np.mean(a):.2f}',[round(x,2) for x in a],flush=True)
