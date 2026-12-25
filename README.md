# 誰說 · Who Spoke?

An interactive exploration of computational linguistics, artificial creativity, and language accessibility.

Start with 梨花又開了 (“Pear blossoms open again”). Open **Inner Machinations** to see which character might follow. Change the temperature, choose a character, and watch the next distribution change. Compare a generated continuation with **Possible readings** and **Parallel English**.

## The reader

* **字字開花 · Character Garden** lets you compose an opening from 376 Chinese characters using pinyin, English glosses, or themes. Eight more symbols handle punctuation, spacing, poem boundaries and unknown input.
* **Inner Machinations** ranks the seven most probable next symbols for the current opening. It excludes the unknown marker, rescales log probabilities by temperature and normalizes across all eligible symbols. Selecting a result appends it. These are sampling probabilities, not a record of internal reasoning.
* **Possible readings** uses a hand-built phrase list with a longest-match heuristic. Glosses and machine translation can miss word boundaries, polysemy, and missing subjects.
* **春雨 · Spring Rain** and **白鶴 · White Crane** independently toggle original animation and audio. Both start off.

## Run locally

Serve this directory with `python3 -m http.server 8080 --bind 127.0.0.1` and visit http://127.0.0.1:8080/. For deployment, serve the directory over HTTPS. No API key or build step is required.

On startup the browser requests the [original sampler](https://cdn.openai.com/ctf-cdn/daughter-poetry-sampler/ee89db84-2c67-4b71-8e74-06f09fb077b5/index.html) from OpenAI's CDN. The site checks a pinned SHA-256 digest before loading the sampler worker and weights into browser memory. Those files are not in this repository. If the source changes or access is unavailable, generation will be unavailable until the new source is reviewed. The character picker still works. No poem text is sent to a model service. Translation downloads about 39 MB from the same site on first use.

## Sources

Independent reader by Cormac League. See [OpenAI’s investigation](https://openai.com/index/surprising-agent-behavior-in-eim1/) for the original work. The step 400 poetry model was trained on 1,689 excerpts. The browser computes predictions locally. No claim of OpenAI endorsement or ownership of the model is made.

Mozilla Firefox Translations and Bergamot are distributed under MPL 2.0. See [translation notices and source links](mt/NOTICE.txt) and [license](mt/MPL.txt). Mandarin readings were assisted by pypinyin. The original erhu and rain recordings were generated with Sound for this project.
