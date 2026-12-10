# Building on Neuron

## How changes get in
1. Fork this repo (or make a branch if you were given write access).
2. Make your change and open a pull request against `main`.
3. The owner reviews it. Nothing reaches the live Neuron until it's merged.

## Make a new Dendrite
1. Copy `dendrites/fantasy/` to `dendrites/<your-id>/`.
2. Edit `dendrite.json`: id, name, color, description, which synapses it needs, and the db document it reads.
3. Your JS must define `pgFantasy`-style render + bind functions for your tab (rename them for your Dendrite) and may add dots to the core through `clusterItems`.
4. Write `GUIDE.md`: the setup and refresh steps another person's Claude follows. Assume a free Claude plan that can't run scripts against outside sites; always include a web-fetch fallback.
5. Treat all data as text: escape before putting it in HTML.
6. `python tools/build.py <your-id>` and open `dist/neuron-<your-id>.html` to check it.

## Don'ts
- No personal data, API keys or tokens in commits.
- Don't change `soma/` in the same pull request as a Dendrite unless you have to; it affects everyone.
