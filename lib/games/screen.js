/**
 * 지금 보이는 화면 높이(판 크기를 맞출 때 써요).
 * 내용이 옆으로 삐져나오면 폰 브라우저는 화면 전체를 조금 줄여 보여 주면서 innerHeight를 그만큼 크게 알려 줘요.
 * 줄인 비율(scale)을 곱하면 원래 높이로 돌아와요. 손가락으로 확대한 때(1보다 큼)는 그대로 둬요
 */
export const screenHeight = () => window.innerHeight * Math.min(1, window.visualViewport?.scale ?? 1);
