# Benchlist

**Which used Mac is worth a look?** You have $500, you write code on the train, and the seller never mentioned memory. Benchlist gives you the one question that matters. Answer it and the same space becomes a checklist you can take to the meetup.

[Download the single-file demo](https://raw.githubusercontent.com/webnomous/benchlist/main/docs/index.html) · [How OpenUI drives it](src/program.mjs) · [Tests](test/bench.test.mjs)

![Fictional listings for a Mac mini and a MacBook Air. An interactive sheet asks how much memory the laptop has.](docs/preview.jpg)

## Try it in a minute

Save [`docs/index.html`](docs/index.html) to your computer, then open the file in a modern browser. It includes all the code, artwork and fonts. You can disconnect from the internet and keep using it.

1. In **Desk or bag**, a $325 desktop fails the laptop requirement. The Air costs $435 plus $25. Its memory is missing.
2. In **Seller replied?**, pick **16 GB**. The question turns into an in-person checklist. Mark the first two items.
3. Drop **My limit** to $450. You’re $10 over. The most you could offer for the computer itself is $425. Restore $500 and save the field sheet. Both checkmarks survive.
4. Choose **Change brief** and pick the email and spreadsheets example. A desktop now fits. The $325 mini costs $135 less, and the checklist puts ports ahead of batteries.
5. Paste a description under **Edit listings**. Read it, check the suggested fields, then choose **Compare both**. Leave missing costs blank. Enter zero only when you know they’re zero.

The sample listings are fictional. All amounts are whole US dollars. The presets are illustrative minimums for this shortlist. Check the exact model, software requirements, condition and complete cost yourself. A $0 fee and an unknown fee mean different things.

## How a sentence becomes a screen

The standalone demo includes [six actual outputs](src/examples.json) from a small local Qwen3 model. Pick one or set the controls yourself. To write a new brief, run the optional local model below.

For a commuter who writes software, the generated part is exactly four lines of OpenUI Lang.

```text
$work = "Code"
$shape = "Laptop"
test = Battery()
root = Desk(controls, [left, right], sheet, test)
```

The model picks a workload, portability requirement and inspection focus. A grammar fixes the shape of its answer. The app checks every character against an allowlist and offers a preview before applying a live result.

[The compiler](src/program.mjs) appends the definitions for those forward references. The official `@openuidev/react-lang` renderer runs the resulting program. Open **View OpenUI** at any time to see the generated lines, trusted definitions and current variable values.

- **State.** The controls write to `$work`, `$shape`, `$budget`, `$pin`, `$ramA` and `$ramB` through `useStateField`.
- **Facts.** Two `@Check` calls evaluate the known specs and costs. `@Choose` evaluates the two results and any manual selection. A missing quote can be worth asking about. A cleared slot can’t beat a real offer.
- **Actions.** A conditional in OpenUI switches between `Ask`, `Inspect`, `BudgetGap` and `Pass`. A seller reply updates the same program. No further model call is needed.
- **Local data.** Listings go through a small [rule-based parser](src/listings.mjs) in the browser. It can misread ambiguous text. Review its suggestions. Only the sentence entered in **My brief** goes to the optional local model. Leave out names and contact details. There is no account, automatic save, seller contact or checkout. Copying a question and saving a text file are explicit actions. External help links open only on request.

## Run from source

Tested with Node.js 24 and npm. From the project root, run

```sh
npm ci --ignore-scripts
npm test
npm run build
npm start
```

Open <http://127.0.0.1:4176/> or open `dist/index.html` directly. The build produces one self-contained file. The tests exercise the OpenUI parser and renderer runtime across six briefs and three listing pairs, 432 combinations of interactive state, incomplete offers, field-sheet output and budget arithmetic.

## Optional fresh generations on your own CPU

Use Python 3.11 or newer, a C++ build toolchain and CMake. Install [llama-cpp-python](https://github.com/abetlen/llama-cpp-python) inside a virtual environment. On macOS the following CPU-only build uses Accelerate.

```sh
python3 -m venv .venv
. .venv/bin/activate
CMAKE_ARGS="-DGGML_METAL=OFF -DGGML_BLAS=ON -DGGML_BLAS_VENDOR=Apple -DGGML_OPENMP=OFF" \
  python -m pip install -r requirements.txt
```

On other systems install the requirements using the platform's standard CPU build. Download [Qwen3 0.6B Q8_0 GGUF](https://huggingface.co/Qwen/Qwen3-0.6B-GGUF/resolve/main/Qwen3-0.6B-Q8_0.gguf) from the [official Qwen repository](https://huggingface.co/Qwen/Qwen3-0.6B-GGUF). The worker checks its SHA-256 at startup.

```text
9465e63a22add5354d9bb4b99e90117043c7124007664907259bd16d043bb031
```

Stop the earlier local server, then start it with the model path.

```sh
export BENCHLIST_MODEL="/absolute/path/to/Qwen3-0.6B-Q8_0.gguf"
export BENCHLIST_PYTHON="$PWD/.venv/bin/python"
npm start
```

Visit the local address, wait for **Local model ready**, then use **Change brief → Generate locally**. Try “I write emails at home with an external monitor. I need USB ports.” A small model can choose the wrong settings. Review the preview and adjust the controls as needed. The local server handles one generation at a time. If the model is missing or unavailable, use the recorded programs.

## Credits

Webnomous, LLC built Benchlist for the Application track of [Burn the Chat](https://www.burnthechat.com/), with Codex assistance on implementation, illustration, testing and demo production. Qwen3 generated the included OpenUI examples on a local CPU. The model weights are distributed separately under the terms in the model repository.

The original code and artwork are [MIT licensed](LICENSE). The HTML includes the dependency and font notices for OpenUI, React, Zod, Public Sans, Fraunces and IBM Plex Mono. Apple and Mac product names identify the devices being compared. This independent demo has no affiliation with Apple.
