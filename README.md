# Why We Didn’t Solve ARC with Deep Reinforcement Learning

Interactive three-chapter research writeup on building a symbolic RL environment, a compositional transformer world model, and a Dreamer-style agent for ARC-AGI.

**Live site:** https://francescobraicovich.github.io/arc-agi-with-rl/

## Pages

- [Home](https://francescobraicovich.github.io/arc-agi-with-rl/) (`index.html`) — story, interactive ARC-AGI-1 task demo, and overview
- [01 / The Environment](https://francescobraicovich.github.io/arc-agi-with-rl/environment.html) (`environment.html`) — symbolic DSL, dense reward, Wolpertinger agent, and offline experiments
- [02 / The World Model](https://francescobraicovich.github.io/arc-agi-with-rl/world-model.html) (`world-model.html`) — deterministic DSL, compositional vs holistic embeddings, 50-step rollouts, and gradient search
- [03 / The Dreamer](https://francescobraicovich.github.io/arc-agi-with-rl/dreamer.html) (`dreamer.html`) — actor-critic trained inside the frozen world model

## Companion code repositories

| Chapter | Repository | Description |
|---|---|---|
| 01 / The Environment | [`arc-environment`](https://github.com/francescobraicovich/arc-environment) | Symbolic DSL, grid RL environment, Wolpertinger agent, and original report PDF |
| 02 / The World Model | [`arc-world-model`](https://github.com/francescobraicovich/arc-world-model) | Deterministic 2,070-action DSL (`arc3/`), 41M compositional world model, and gradient search |
| 03 / The Dreamer | [`arc-dreamer`](https://github.com/francescobraicovich/arc-dreamer) | Dreamer-style actor-critic trained inside the frozen world model |

## Local preview

```bash
python3 -m http.server 8000
```
