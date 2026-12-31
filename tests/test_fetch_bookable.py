import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_bookable as fb  # noqa: E402


def test_a_week_with_no_opening_stops_the_run_instead_of_losing_the_hidden_groups():
    assert fb.hidden([{"itemId": 3}, {"itemId": 1}, {"itemId": 3}, {"itemId": 2}], {1: {}}, 1035) == [2, 3]
    assert fb.hidden([{"itemId": 3}], {1: {}}, 1035, [1, 7]) == [3, 7]  # 7: closed for now, seen last run
    with pytest.raises(AssertionError, match="1035"):
        fb.hidden([], {1: {}}, 1035)


FORM = """
<input type="text" name="email" id="email" required>
<div class="form-group s-lc-eq-q s-lc-eq-q2784"><fieldset><legend class="x">
  Done the <a href="#">orientation</a>? * </legend>
  <input type="checkbox" name="q2784[]" value="Yes &amp; passed" ></fieldset></div>
<div class="form-group s-lc-eq-q s-inph-ox" id="trap"><label for="z">Zip</label>
  <input id="z" name="Zip" type="text" required="required"></div>
<script>var element = document.getElementById("trap"); element.parentNode.removeChild(element);</script>
<div class="form-group s-lc-eq-q s-lc-eq-q2245"><label for="q2245">Group size *</label>
  <select name="q2245" id="q2245" required><option value="">Select...</option><option>2</option><option>3</option></select></div>
<div class="form-group s-lc-eq-q s-lc-eq-q7"><label for="q7">Anything else</label><textarea name="q7"></textarea></div>
"""


def test_the_form_s_questions_are_read_in_its_words_without_the_input_it_removes():
    html = fb.as_shown(FORM)
    assert "Zip" not in html
    assert fb.questions(html) == [
        {"name": "q2784[]", "label": "Done the orientation ?", "kind": "checkbox", "options": ["Yes & passed"], "required": True},
        {"name": "q2245", "label": "Group size", "kind": "select", "options": ["2", "3"], "required": True},
        {"name": "q7", "label": "Anything else", "kind": "textarea", "options": [], "required": False},
    ]


def test_email_endings_are_read_with_or_without_the_at_sign():
    assert fb.domains("if (email.search(/ucalgary.ca/i) !== -1) {} email.search(/@ucalgary.ca/i)") == ["ucalgary.ca", "@ucalgary.ca"]
