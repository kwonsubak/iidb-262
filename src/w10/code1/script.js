// W11-1 / W11-2 공통: 현재 화면 너비와 각 단계의 실제 px 값을 표시합니다.
// (글자 크기 자체는 100% CSS로 정해집니다. JS는 '보여주기'만 합니다.)

function updateReadout() {
  document.querySelector(".readout__vw").textContent = `${window.innerWidth}px`;

  document.querySelectorAll(".row").forEach((row) => {
    const sample = row.querySelector(".row__sample");
    const px = parseFloat(getComputedStyle(sample).fontSize);
    row.querySelector(".row__px").textContent = `${px.toFixed(1)}px`;
  });
}

window.addEventListener("resize", updateReadout);
document.addEventListener("change", updateReadout); // W11-2의 방식 전환 버튼용
document.fonts.ready.then(updateReadout);
updateReadout();
