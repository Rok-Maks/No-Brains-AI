import {clamp} from 'http://127.0.0.1:5000/JavaScript/utils.js'
//SETTINGS

//elements
let flex_cont = document.querySelector(".flex-container")
let settings_menu = flex_cont.querySelector("#settings")
let close_btn = settings_menu.querySelector(".close-btn")
let settings_btn = document.querySelector("#settings-btn")

//fields
let model_options = settings_menu.querySelector("#model-select")
let num_ctx = settings_menu.querySelector("#num_ctx")
let num_predict = settings_menu.querySelector("#num_predict")
let temperature = settings_menu.querySelector("#temperature")
let top_p = settings_menu.querySelector("#top_p")
let top_k = settings_menu.querySelector("#top_k")

//sliders
let temperature_slider = settings_menu.querySelector(".temperature.range-value")
let top_p_slider = settings_menu.querySelector(".top_p.range-value")


let defaultSettings  = {
    modelName: "instruct-abliterated",
    num_ctx: 8192,
    num_predict: 1024,
    temperature: "1.00",
    top_p: "0.95",
    top_k: 50,
}
let settings_data = JSON.parse(localStorage.getItem("settings")) || defaultSettings
let settings_fetched = false //untill true will fetch settings on every menu close, regardless of changes 

//initial fetch
try{
    fetch(`http://127.0.0.1:5000/api/chat/settings`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(settings_data)
    });
    settings_fetched = true
}
catch(err){
    console.error(err)
}
console.log(settings_data)

//display new settings
model_options.value = settings_data["modelName"]
num_ctx.value = settings_data["num_ctx"]
num_predict.value = settings_data["num_predict"]
temperature.value = parseFloat(settings_data["temperature"]).toFixed(2)
top_p.value = parseFloat(settings_data["top_p"]).toFixed(2)
top_k.value = settings_data["top_k"]
temperature_slider.value = settings_data["temperature"]
top_p_slider.value = settings_data["top_p"]


async function saveSettingsData(){
    let new_stngs = {}
    new_stngs["modelName"] = model_options.value
    new_stngs["num_ctx"] = parseFloat(num_ctx.value) || 0 //avoid NaN
    new_stngs["num_predict"] = parseFloat(num_predict.value) || 0
    new_stngs["temperature"] = parseFloat(temperature.value) || 0
    new_stngs["top_k"] = parseFloat(top_k.value) || 0
    new_stngs["top_p"] = parseFloat(top_p.value) || 0
    if (JSON.stringify(new_stngs) !== JSON.stringify(settings_data) || !settings_fetched){
        const response = await fetch(`http://127.0.0.1:5000/api/chat/settings`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(new_stngs)
        });
        settings_data = new_stngs
        settings_fetched = true
        console.log(settings_data)
    }
    localStorage.setItem("settings", JSON.stringify(settings_data))
}

//Open settings menu
settings_btn.addEventListener('click', (e)=>{
    flex_cont.style.visibility = "visible"
    flex_cont.style["backdrop-filter"] = "blur(2px)"
    settings_menu.style.transform = "translate(0, 0)" //animation
    flex_cont.style["z-index"] = "4"
})

let mouse_down_target //check if mouse down and mouse up were on the same element
flex_cont.addEventListener('click', async (e)=>{
    if (mouse_down_target === e.target && e.target.classList.contains("close-trigger")){ //only for certain elements (flex-cont and close-btn)
        flex_cont.style.visibility = "hidden"
        flex_cont.style["backdrop-filter"] = "blur(0)"
        settings_menu.style.transform = "translate(0, 100vh)"
        flex_cont.style["z-index"] = "2"
        modal_cont.style.visibility = "hidden"
        modal_image.style.transform = "scale(0.1)"
        await saveSettingsData()
        mouse_down_target = undefined
    }
})

flex_cont.addEventListener('mousedown', async (e)=>{
    if (e.target.classList.contains("close-trigger")){
        mouse_down_target = e.target
    }
})

//Sync sliders and input fields
top_p_slider.addEventListener("input", (e)=>{
    top_p.value = parseFloat(top_p_slider.value).toFixed(2)
})

top_p.addEventListener("input", (e)=>{
    top_p_slider.value = parseFloat(top_p.value)
})
top_p.addEventListener("blur", (e)=>{
    top_p.value =(clamp(parseFloat(top_p.value.replaceAll(",", ".")) || 0, 0, 1)).toFixed(2)
})
top_p.addEventListener("focus", (e)=>{
    top_p.value = Math.round(parseFloat(top_p.value)*100)/100
    top_p.setSelectionRange(0, top_p.value.length);
})



temperature_slider.addEventListener("input", (e)=>{
    temperature.value = parseFloat(temperature_slider.value).toFixed(2)
})

temperature.addEventListener("input", (e)=>{
    temperature_slider.value = parseFloat(temperature.value)
})
temperature.addEventListener("blur", (e)=>{
    temperature.value =(clamp(parseFloat(temperature.value.replaceAll(",", ".")) || 0, 0, 2)).toFixed(2)
})
temperature.addEventListener("focus", (e)=>{
    temperature.value = Math.round(parseFloat(temperature.value)*100)/100
    temperature.setSelectionRange(0, temperature.value.length);
})

//avoid NaN in input fields
num_ctx.addEventListener("blur", (e)=>{
    num_ctx.value = parseInt(num_ctx.value) || 0
})
num_predict.addEventListener("blur", (e)=>{
    num_predict.value = parseInt(num_predict.value) || 0
})
top_k.addEventListener("blur", (e)=>{
    top_k.value = parseInt(top_k.value) || 0
})