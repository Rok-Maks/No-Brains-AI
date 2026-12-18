export function arraysEqual(a, b){
    return a.length === b.length && a.every((val, index) => val === b[index]);
}
export function clamp(num, min=0, max){
    return Math.min(Math.max(num, min), max);   
}