//IMAGE MODAL WINDOW

//elements
let flex_cont = document.querySelector(".flex-container")
let modal_cont = document.querySelector("#modal-container")
let modal_image = document.querySelector(".modal-image")

//Fix image border size
function adjustImageSize() {
    const img = modal_image;
    const container = modal_image.parentElement;

    const naturalWidth = img.naturalWidth;
    const naturalHeight = img.naturalHeight;

    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;

    const scale = Math.min(containerWidth / naturalWidth, containerHeight / naturalHeight);

    const displayWidth = naturalWidth * scale;
    const displayHeight = naturalHeight * scale;

    img.style.width = `${displayWidth}px`;
    img.style.height = `${displayHeight}px`;
}


document.querySelector("body").addEventListener('click', (e)=>{
    let target = e.target.classList.contains("open-image") ? e.target : e.target.closest(".open-image")
    if (target && !e.target.classList.contains("remove-file-btn")){
        let image = target.style["background-image"].replaceAll('url("', "").replaceAll('")', "")
        modal_image.src = image
        adjustImageSize()
        flex_cont.style.visibility = "visible"
        flex_cont.style["backdrop-filter"] = "blur(2px)"
        flex_cont.style["z-index"] = "4"
        modal_cont.style.visibility = "visible"
        modal_image.style.transform = "scale(1)"
    }
})

window.addEventListener('resize', (e)=>{if (modal_cont.style.visibility === "visible") adjustImageSize()})