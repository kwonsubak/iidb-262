// W11-4 OKLCH 슬라이더
// 슬라이더 값을 CSS 변수(--h, --c)로 넘겨 줄 뿐, 색 계산은 모두 CSS가 합니다.

const root = document.documentElement;
const inH = document.querySelector(".in-h");
const inC = document.querySelector(".in-c");
const swatches = document.querySelectorAll(".swatch");
const codeOut = document.querySelector(".code__out");

function update() {
  const h = Number(inH.value);
  const c = Number(inC.value);

  root.style.setProperty("--h", h);
  root.style.setProperty("--c", c);
  document.querySelector(".out-h").textContent = h;
  document.querySelector(".out-c").textContent = c.toFixed(2);

  // 각 칸의 실제 oklch 값을 글자로 표시하고, 복사용 코드를 만든다
  const lines = [];
  swatches.forEach((swatch) => {
    const l = parseFloat(swatch.style.getPropertyValue("--l"));
    const k = parseFloat(swatch.style.getPropertyValue("--k"));
    const value = `oklch(${l}% ${(c * k).toFixed(3)} ${h})`;
    swatch.textContent = value;
    lines.push(`  --brand-${l}: ${value};`);
  });
  codeOut.textContent = `:root {\n${lines.join("\n")}\n}`;
}

inH.addEventListener("input", update);
inC.addEventListener("input", update);
update();
