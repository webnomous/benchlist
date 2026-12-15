"""Generate a small OpenUI program on the user's CPU. No network or downloads.

The only input is one buyer's brief, without listings, seller details, or pricing.
The grammar cannot emit vendor claims, product recommendations, URLs or actions.
"""
import hashlib
import json
import os
from pathlib import Path
import sys
from llama_cpp import Llama, LlamaGrammar

SHA256 = "9465e63a22add5354d9bb4b99e90117043c7124007664907259bd16d043bb031"
ROOT = "root = Desk(controls, [left, right], sheet, test)"
GRAMMAR = r'''
root ::= "$work = \"" work "\"\n$shape = \"" shape "\"\ntest = " focus "()\nroot = Desk(controls, [left, right], sheet, test)"
work ::= "Everyday" | "Code" | "Video"
shape ::= "Laptop" | "Either"
focus ::= "Battery" | "Ports" | "Screen" | "Storage"
'''
SYSTEM = """Write an OpenUI Lang screen for a used Mac shopper.
$work is Code for programming, Xcode, software development or compiling. Video for editing film, 4K or video production. Everyday for writing, calls, email or web browsing.
$shape is Laptop if the computer must be portable for travel, daily commuting or classes. Otherwise use Either, especially if working from a desk.
Choose one important test to show. Battery for battery life and travel. Screen for color or pixels. Ports for external devices or a desk with monitors. Storage for free space and large files.
Return four lines of OpenUI and nothing else."""
SHOTS = [
    ("I write and check my email on a train. I need long battery life.", "Everyday", "Laptop", "Battery"),
    ("I develop in Xcode at a desk with an external monitor.", "Code", "Either", "Ports"),
    ("I edit 4K movies at home. I care about display color.", "Video", "Either", "Screen"),
    ("I want to write software during travel. I need a battery that lasts.", "Code", "Laptop", "Battery"),
    ("Office work on a desktop with USB equipment.", "Everyday", "Either", "Ports"),
    ("I edit large videos at my desk and need a big SSD.", "Video", "Either", "Storage"),
]


def turn(role, content):
    return "<|im_start|>" + role + "\n" + content + "<|im_end|>\n"


def prompt(brief):
    history = turn("system", SYSTEM)
    for goal, work, carry, focus in SHOTS:
        program = f'$work = "{work}"\n$shape = "{carry}"\ntest = {focus}()\n{ROOT}'
        history += turn("user", goal) + turn("assistant", program)
    return history + turn("user", brief) + "<|im_start|>assistant\n<think>\n\n</think>\n\n"


def run():
    model = Path(os.environ["BENCHLIST_MODEL"])
    with model.open("rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != SHA256:
            raise ValueError("Use the pinned Qwen3 0.6B Q8_0 GGUF from the README.")
    llm = Llama(model_path=str(model), n_ctx=2048, n_threads=3, n_gpu_layers=0,
                seed=917, verbose=False)
    print(json.dumps({"ready": True}), flush=True)
    for line in sys.stdin:
        try:
            brief = json.loads(line)["brief"]
            if not isinstance(brief, str) or not 1 <= len(brief.strip()) <= 240 or "<|" in brief:
                raise ValueError("Enter a one-sentence brief.")
            response = llm.create_completion(prompt(brief), temperature=0, max_tokens=80,
                    grammar=LlamaGrammar.from_string(GRAMMAR, verbose=False), stream=True)
            for chunk in response:
                part = chunk["choices"][0]["text"]
                if part:
                    print(json.dumps({"chunk": part}), flush=True)
            print('{"done":true}', flush=True)
        except (ValueError, KeyError, TypeError, RuntimeError):
            print('{"error":"Local generation failed. Use the controls instead."}', flush=True)


if __name__ == "__main__":
    run()
