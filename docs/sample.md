# Tab Render sample

Open this file in Firefox and press **Alt+Shift+R**. Everything below renders the way GitHub shows it.

## Text

**Bold**, *italic*, ~~strikethrough~~, `inline code`, <kbd>Ctrl</kbd>+<kbd>C</kbd> and a [link to the README](../README.md).

> A quote, with a nested list:
> - one
> - two

> [!TIP]
> Alerts work too: `NOTE`, `TIP`, `IMPORTANT`, `WARNING` and `CAUTION`.

## Lists and tables

- [x] Render Markdown
- [x] Render code files
- [ ] Take a break

| Feature | Markdown | Code |
|---|:---:|:---:|
| Syntax colors | ✓ | ✓ |
| Line links (`#L12`) | | ✓ |
| Math and diagrams | ✓ | |

## Code

```python
def greet(name: str) -> str:
    """Say hello."""
    return f"Hello, {name}!"
```

```rust
fn main() {
    println!("{}", (1..=10).sum::<u32>());
}
```

## Math

The area of a circle is $A = \pi r^2$, and

$$
\sum_{n=1}^{\infty} \frac{1}{n^2} = \frac{\pi^2}{6}
$$

## Diagram

```mermaid
graph LR
  File[README.md] --> Render{Tab Render}
  Render --> Preview[Preview tab]
  Render --> Saved[Downloads/tab-render/md/README.html]
```

## Image

<img src="../icons/icon.svg" alt="Tab Render icon" width="64">

<details>
<summary>Click to expand</summary>

Hidden until opened, like on GitHub.

</details>
