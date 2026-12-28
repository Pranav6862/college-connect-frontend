import React from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

/**
 * The `field` (labelled <Input>) and `text` (labelled <Textarea>)
 * render helpers every form body uses. They close over the modal's
 * `item` so edit forms prefill from existing values. `field` spreads
 * opts AFTER defaultValue, so opts win over the item value (used to
 * prefill e.g. today's date in the post form).
 */
export function makeFieldHelpers(item) {
    const field = (name, label, opts = {}) => (
      <label>
        {label}
        <Input name={name} defaultValue={item?.[name] || ""} {...opts} />
      </label>
    );
    const text = (name, label, required = true) => (
      <label>
        {label}
        <Textarea
          aria-label={label}
          name={name}
          required={required}
          defaultValue={item?.[name] || ""}
        />
      </label>
    );
  return { field, text };
}
