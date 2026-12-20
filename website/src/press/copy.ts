/** Preserve the original label and child icons after feedback, including offline use. */
export function setupCopy() {
  document.querySelectorAll<HTMLButtonElement>("[data-copy-text]").forEach((button) => {
    const original = Array.from(button.childNodes);
    const content = button.dataset.copyText!;
    let timer: number;
    button.setAttribute("aria-live", "polite");
    button.addEventListener("click", async () => {
      let copied = false;
      try {
        await navigator.clipboard.writeText(content);
        copied = true;
      } catch {
        const field = document.createElement("textarea");
        field.value = content;
        field.className = "copy-fallback";
        field.setAttribute("aria-label", "选中文字后复制");
        (button.closest("dialog") ?? document.body).append(field);
        field.focus({ preventScroll: true });
        field.select();
        field.classList.add("manual");
        field.select();
        field.onblur = () => field.remove();
      }
      button.textContent = copied ? "已复制" : "已选中，请手动复制";
      clearTimeout(timer);
      timer = window.setTimeout(() => button.replaceChildren(...original), 1850);
    });
  });
}
