import { useEffect, useId } from "react";

// Reuse native constraints to associate field errors without changing domain validation.
export function useFieldFeedback(error, summary) {
  const id = useId();
  useEffect(() => {
    const message = summary.current, form = message?.closest("form");
    if (!error || !form) return;
    message.id = id;
    const fields = [...form.elements].filter(field => field.willValidate && !field.validity.valid);
    const clear = field => {
      field.removeAttribute("aria-invalid");
      const descriptions = (field.getAttribute("aria-describedby") || "").split(" ").filter(value => value && value !== id);
      if (descriptions.length) field.setAttribute("aria-describedby", descriptions.join(" ")); else field.removeAttribute("aria-describedby");
    };
    for (const field of fields) {
      field.setAttribute("aria-invalid", "true");
      field.setAttribute("aria-describedby", [...new Set([...(field.getAttribute("aria-describedby") || "").split(" ").filter(Boolean), id])].join(" "));
    }
    if (fields.length) fields[0].focus();
    const changed = event => { if (fields.includes(event.target) && event.target.validity.valid) clear(event.target); };
    form.addEventListener("input", changed);
    return () => { form.removeEventListener("input", changed); fields.forEach(clear); };
  }, [error, id, summary]);
}
