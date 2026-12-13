"""Fine-tune NeDO on the Wiki shirt's spring energy. Run with the upstream
nedo checkout on PYTHONPATH. Input comes from tools/sample-kaised.mjs.
Usage: python tools/bake-kaised.py WORKDIR public/assets/node-styles/kaised-lift.bin
WORKDIR contains nedo/ (8124a20), poses.json and local training artifacts.
"""
from pathlib import Path
import json
import struct
import sys

import numpy as np
import torch
from nedo.config import load_checkpoint, save_checkpoint
from nedo.nn.network import LearnedOptimizer, MeshGraph

work, out = map(Path, sys.argv[1:])
device = "cuda" if torch.cuda.is_available() else "cpu"
torch.set_num_threads(4)
torch.manual_seed(42)
data = json.loads((work / "poses.json").read_text())
pins = torch.tensor(data["pinned"], device=device)
poses = torch.tensor(data["frames"], device=device).reshape(-1, len(pins), 3)
links = torch.tensor(data["links"], device=device).view(-1, 4)
a, b = links[:, :2].long().T
rest, stiffness = links[:, 2:].T
edges = links[stiffness > .2, :2].long().T
# NeDO flattens batch and vertex axes. Keep each pose a disconnected graph.
def pose_graph(batch):
    directed = torch.cat([edges, edges.flip(0)], 1)
    merged = torch.cat([directed + i * len(pins) for i in range(batch)], 1)
    return MeshGraph.build(merged, batch * len(pins))


graphs = {n: pose_graph(n) for n in (2, 4)}
ckpt = load_checkpoint(work / "nedo/checkpoints/2026-12-08.pt")
net = LearnedOptimizer(**ckpt["config"]["network"]).to(device)
net.load_state_dict(ckpt["network"])
print(device, poses.shape, flush=True)


def energy(x, target):
    # Implicit elastic relaxation near the collision-constrained pose.
    # Tether to the sampled pose to retain body clearance and sleeve motion.
    stretch = (x[:, a] - x[:, b]).norm(dim=-1) - rest
    inertia = x - target
    return ((stiffness * stretch.square()).sum(1)
            + 2 * inertia.square().sum((1, 2))
            + .002 * inertia[:, ~pins, 1].sum(1))


def relax(target, optimizer=None):
    x = target
    history = net.initial_history(x)
    for _ in range(8):
        x = x.detach().requires_grad_()
        grad, = torch.autograd.grad(energy(x, target).sum(), x)
        update, history = net(gradient=grad, history=history, pinned=pins, graph=graphs[len(x)])
        history = history.detach()
        candidate = x.detach() + update.masked_fill(pins[None, :, None], 0)
        candidate = target + (candidate - target).clamp(-.003, .003)
        loss = energy(candidate, target)
        if optimizer:
            optimizer.zero_grad(set_to_none=True)
            loss.mean().backward()
            torch.nn.utils.clip_grad_norm_(net.parameters(), 1., error_if_nonfinite=True)
            optimizer.step()
        with torch.no_grad():
            x = torch.where((loss < energy(x, target))[:, None, None], candidate, x)
    return x


held = poses[1::4]
train = poses[[i for i in range(len(poses)) if i % 4 != 1]]
def score():
    return energy(relax(held), held).mean().item()


base = score()
best = base
best_step = 0
best_state = ckpt["network"]
opt = torch.optim.AdamW(net.parameters(), lr=2e-5)
print("held-out initial, pretrained", energy(held, held).mean().item(), base, flush=True)
for epoch in range(4):
    for x in train[torch.randperm(len(train))].split(2):
        relax(x, opt)
    val = score()
    print("steps, held-out", (epoch+1)*48, val, flush=True)
    if val < best:
        best, best_step = val, (epoch+1)*48
        best_state = {k: v.detach().cpu().clone() for k, v in net.state_dict().items()}

net.load_state_dict(best_state)
save_checkpoint(work / "kaised.pt", dict(config=ckpt["config"], network=best_state))
result = torch.cat([relax(batch) for batch in poses.split(2)])
if not torch.isfinite(result).all() or not torch.equal(result[:, pins], poses[:, pins]):
    raise ValueError("Invalid trajectory")
print("selected step", best_step, "max offset", (poses-result).abs().max().item(),
      "peak MiB", torch.cuda.max_memory_allocated()/2**20)
# 0.05 mm per unit in model coordinates, centred on the upper body.
q = ((result.cpu().numpy() - [0, 1.5, 0])*20000).round()
if np.abs(q).max() > 32767:
    raise ValueError("Pose outside quantization bounds")
out.write_bytes(struct.pack("<4sII", b"KAI1", len(pins), len(poses)) + q.astype("<i2").tobytes())
