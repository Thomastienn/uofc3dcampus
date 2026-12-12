"""What a refetch replaced, kept on the record itself: "changed": {"date": the day we saw it, "was": the old value}. The
viewer's "New hours" tag reads it (viewer/src/campus/facts/hours/changed.ts)."""


def note(new, old, key, value, today, same=lambda v: v):
    """Put "changed" on each record of `new` whose value(record) differs from the one with the same key(record) in `old`; one
    with no difference keeps the note it had. A record new to the list, or with no value (None) on either side, gets none.
    same(value): the part compared. -> the records that changed this time."""
    before, out = {key(r): r for r in old}, []
    for r in new:
        b = before.get(key(r))
        was, now = b and value(b), value(r)
        if not was or not now:
            continue
        if same(was) != same(now):
            r["changed"] = {"date": today, "was": was}
            out.append(r)
        elif "changed" in b:
            r["changed"] = b["changed"]
    return out
