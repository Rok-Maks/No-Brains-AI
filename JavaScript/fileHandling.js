//Imports
import { fitText } from "./complexUtils.js";
import { getUserFiles, pushToUserFiles, setUserFiles } from "./globalVars.js";

//Elements
const inputFileBtn = document.getElementById('file-btn');
const filesContainer = document.getElementById("files-container")
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');

function loadFile(file){
    if (!file) return
    sendBtn.dataset.active = "true";
    const template = document.getElementById("file-template").content.cloneNode(true)
    const delete_button = template.querySelector('.remove-file-btn');
    const fileDiv = template.querySelector('.file');
    const text = template.querySelector('p')
    text.innerHTML = file.name
    pushToUserFiles(file)
    let userFiles = getUserFiles()
    delete_button.addEventListener('click', (event) => {
        const index = userFiles.indexOf(file);
        userFiles.splice(index, 1)
        setUserFiles(userFiles)
        fileDiv.remove()
        if (userFiles.length == 0) {
            sendBtn.dataset.active = "false";
            filesContainer.style.display = "none"
        }
    })
    filesContainer.append(template)
    filesContainer.style.display = "flex"
    fitText(text)
    if (file.type.includes("image")){
        let imageURL = URL.createObjectURL(file)
        fileDiv.style.backgroundImage = `url(${imageURL})`
        file.imageURL = imageURL
    }
    else{
        fileDiv.classList.remove("open-image")
    }
}

//File Input Button
inputFileBtn.addEventListener('change', () => {
    const selectedFiles = inputFileBtn.files;
    for (let i = 0;  i < selectedFiles.length; i++){
        loadFile(selectedFiles[i])
    }
})

userInput.addEventListener('paste', (e) => {
    // Get clipboard data
    const items = (e.clipboardData || window.clipboardData).items;
    if (!items) return;

    // Check for files in clipboard
    for (let i = 0; i < items.length; i++) {
        if (items[i].kind.indexOf('file') !== -1) {
            loadFile(items[i].getAsFile())
        }
    }
})


