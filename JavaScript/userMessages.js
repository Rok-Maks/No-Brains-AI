//Imports
import { getUserFiles, clearUserFiles } from 'http://127.0.0.1:5000/JavaScript/globalVars.js'
import { getLastMessage, setLastMessage, editEvents } from './globalVars.js';
import { fitText, turnToTextField, updateCounter, switchMessage } from './complexUtils.js';
import { requestAi } from './AIMessages.js';

//Elements
const chatWindow = document.getElementById('chat-window');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const clearBtn = document.getElementById('clear-btn');
const filesContainer = document.getElementById("files-container")

//Templates
const userMsgTmp = document.getElementById('user-message-template');

//Variables
let isSending = false

//Class
class UserMessage {
    constructor(obj, text = "", files) {
        this.obj = obj
        this.text = text
        this.files = files
        this.nextMessage = []
    }

    clone() {
        let clone = new UserMessage(this.obj, this.text, this.files)
        clone.nextMessage = this.nextMessage
        clone.previousMessage = this.previousMessage
        return clone
    }

    async edit(newText, newFiles, branch = false) {
        if (this.id === undefined) {
            console.log("This message doesn`t have an id! It can`t be edited")
            return
        }

        let formData = new FormData()
        formData.append('message', newText)
        formData.append('role', "user")
        if (newFiles)
            newFiles.forEach(file => {
                formData.append('files', file);
            });

        try {
            const response = await fetch(`http://127.0.0.1:5000/api/chat/edit/${this.id}?branch=${branch}`, {
                method: 'PUT',
                body: formData
            });

            let data = await response.json();
            if (branch === true) {
                let clone = this.clone()
                clone.nextMessage = []
                clone.text = newText
                clone.id = data.newId
                clone.files = newFiles
                return clone
            }
            else {
                this.text = newText
                this.files = newFiles
            }
        }
        catch (error) {
            console.log(error)
        }
    }
}


//Functions
function checkHasInput(text = undefined, userFiles = undefined) {
    text = text || userInput.value.trim()
    userFiles = userFiles || getUserFiles()
    return ((userFiles.length > 0) || !!text)
}

function syncSendButtonState() {
    const hasInput = checkHasInput();
    const canSend = hasInput && !isSending;

    sendBtn.dataset.active = String(canSend);
    sendBtn.disabled = !canSend; // додатково блокує клік і Enter на кнопці
}

function displayFiles(userFiles, messageContainer, messageFileContainer, messageFileWrapper) {
    messageContainer.style.paddingTop = "120px"
    messageFileContainer.style.display = 'flex'
    for (let i = 0; i < userFiles.length; i++) {
        let template = document.getElementById("file-template").content.cloneNode(true)
        let fileDiv = template.querySelector('.file');
        let button = template.querySelector('.remove-file-btn')
        let text = template.querySelector('p')
        let file = userFiles[i]

        button.style.visibility = "hidden"
        text.innerHTML = file.name
        fileDiv.savedFile = file
        messageFileWrapper.append(template)
        fitText(text)

        if (file.type.includes("image")) {
            fileDiv.style.backgroundImage = `url(${file.imageURL})`
        }
        else {
            fileDiv.classList.remove("open-image")
        }
    }
}

function pasteFiles(e, messageContainer, messageFileContainer, messageFileWrapper, filesToAdd) {
    const items = (e.clipboardData || window.clipboardData).items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
        if (items[i].kind.indexOf('file') !== -1) {
            let file = items[i].getAsFile()

            messageContainer.style.paddingTop = "120px"
            messageFileContainer.style.display = 'flex'
            let template = document.getElementById("file-template").content.cloneNode(true)
            let fileDiv = template.querySelector('.file');
            let button = template.querySelector('.remove-file-btn')
            let text = template.querySelector('p')

            text.innerHTML = file.name
            fileDiv.savedFile = file
            messageFileWrapper.append(template)
            fitText(text)

            if (file.type.includes("image")) {
                let imageURL = URL.createObjectURL(file)
                fileDiv.style.backgroundImage = `url(${imageURL})`
                file.imageURL = imageURL
            }
            else {
                fileDiv.classList.remove("open-image")
            }

            filesToAdd.push(file)
        }
    }
}

function hideTextBox(textBox, currentMessage, text_field, editBtn) {
    textBox.innerHTML = currentMessage.text
    text_field.remove()
    editBtn.style.display = "flex"
}

function submitFileEdits(currentMessage, messageFileContainer, removeFile) {
    let newFiles = [...currentMessage.files]
    Array.from(messageFileContainer.getElementsByClassName('file')).forEach(element => {
        if (element.style.display === 'none') {
            let button = element.querySelector('.remove-file-btn')
            button.removeEventListener('click', removeFile)
            const file = element.savedFile;
            const index = newFiles.indexOf(file);
            if (index !== -1) {
                console.log("File removed")
                newFiles.splice(index, 1);
            }
            else {
                console.log("File wasn't removed: ", newFiles, file)
            }
            element.remove();
        }
    });
    return newFiles
}

function dismissFileEdits(messageFileContainer, currentMessage, messageContainer, removeFile) {
    Array.from(messageFileContainer.getElementsByClassName('file')).forEach(element => {
        if (currentMessage.files.includes(element.savedFile)) {
            let button = element.querySelector('.remove-file-btn')
            button.style.visibility = 'hidden'
            button.removeEventListener('click', (e) => removeFile(e, messageContainer, messageFileContainer))
            element.style.display === 'flex'
        }
        else {
            let button = element.querySelector('.remove-file-btn')
            button.removeEventListener('click', (e) => removeFile(e, messageContainer, messageFileContainer))
            element.remove();
        }
    });
}

function hideFileBox(messageFileContainer, messageContainer) {
    let messageFileWrapper = messageFileContainer.querySelector('.message-file-wrapper')
    if (!messageFileWrapper) { return }
    if (!Array.from(messageFileWrapper.children).some(node => node.style.display !== "none")) {
        messageContainer.style.paddingTop = "0"
        messageFileContainer.style.display = 'none'
    }
}

async function createBranch(newMessage, navigationDiv) {
    let oldMessage = newMessage.previousMessage.currentNextMessage
    newMessage.previousMessage.nextMessage.push(newMessage)
    newMessage.previousMessage.currentNextMessage = newMessage
    updateCounter(oldMessage, newMessage, navigationDiv)

    let formData = new FormData()
    formData.append('message', newMessage.text)
    if (newMessage.previousMessage.id) {
        formData.append('parentId', newMessage.previousMessage.id)//parent message id
    }
    if (newMessage.files && newMessage.files.length > 0) {
        for (let i = 0; i < newMessage.files.length; i++) {
            formData.append("files", newMessage.files[i]);
        }
    }

    let [data, ai_response] = await requestAi(formData)
    if (!data) throw showError(ai_response)
    //Assign user message ID
    if (data.userMessageId !== undefined) {
        newMessage.id = data.userMessageId
        newMessage.nextMessage.push(ai_response)
        newMessage.currentNextMessage = ai_response
    }
    else {
        console.error("No id given to user message ", data.userMessageId, data)
    }

    //Assign ai response ID
    if (data.aiMessageId !== undefined) {
        ai_response.id = data.aiMessageId
        ai_response.previousMessage = newMessage
    }
    else {
        console.error("No id given to user message ", data)
    }
}

//X btn on file event
function removeFileWrapper(event, messageFileContainer, messageContainer) {
    const button = event.currentTarget;
    const element = button.closest('.file');
    element.style.display = 'none'

    hideFileBox(messageFileContainer, messageContainer)
}

function showDltBtns(messageFileContainer, removeFile) {
    Array.from(messageFileContainer.getElementsByClassName('file')).forEach(element => {
        let button = element.querySelector('.remove-file-btn')
        button.style.visibility = 'visible'
        button.addEventListener('click', removeFile)
    });
}

async function finish_edit(event_key, event_ctrlKey, messageFileContainer, text_field, currentMessage, navigationDiv, removeFile, filesToAdd) {
    if (event_key === 'Enter') {
        let branch = event_ctrlKey //If ctrl is pressed - create a new branch
        text_field.disabled = true;

        // Clean up files removed during editing
        let newFiles = submitFileEdits(currentMessage, messageFileContainer, removeFile)
        filesToAdd.forEach(file => { newFiles.push(file) });

        let newMessage = await currentMessage.edit(text_field.value, newFiles, branch)
        currentMessage = newMessage || currentMessage //new message is undefined if !branch

        if (branch) {
            await createBranch(newMessage, navigationDiv)
        }
    }
    return currentMessage
    // else if(event.key === 'Escape'){}
}

function showError(error) {
    console.log(error.statusText, error.status)
    let errorText = error.statusText || error || 'Unknown error'
    let errorStatus = error.status || ''
    const errorDiv = document.createElement('div');
    errorDiv.style.color = 'red'
    errorDiv.style.marginBottom = "10px"
    errorDiv.innerHTML = `<b>Error:</b> ${errorStatus} ${errorText}`
    chatWindow.append(errorDiv);
    chatWindow.scrollTop = chatWindow.scrollHeight; // Scroll down
    console.error(error)
}

// Main function for sending a user message 
async function sendMessage() {
    let userFiles = getUserFiles()
    const text = userInput.value.trim();
    if (!checkHasInput(userFiles, text)) return; // don't send if field is empty and no files attached
    if (isSending) {
        console.log("wait a bit, woudn`t ya?")
        return
    }

    isSending = true
    syncSendButtonState()

    try {
        // 1. Display user messgae in the chat window
        let messageBox = userMsgTmp.content.cloneNode(true);
        let messageContainer = messageBox.querySelector('.user-message');
        let textBox = messageContainer.querySelector('.chat-message')
        let navigationDiv = messageContainer.querySelector('.navigation-buttons')
        let messageFileContainer = messageBox.querySelector(".message-file-container")
        let messageFileWrapper = messageFileContainer.querySelector(".message-file-wrapper")

        textBox.innerHTML = text
        console.log(text)
        chatWindow.append(messageBox)
        userInput.value = '';
        userInput.rows = 1
        chatWindow.scrollTop = chatWindow.scrollHeight; // Scroll to the bottom
        sendBtn.dataset.active = "false";

        Array.from(filesContainer.getElementsByClassName('file')).map(node => node.remove());
        filesContainer.style.display = "none"

        let formData = new FormData() //a flat key-value Json container that also accepts binary stuff (aka files)
        formData.append('message', text)
        if (userFiles && userFiles.length > 0) { displayFiles(userFiles, messageContainer, messageFileContainer, messageFileWrapper) }
        userFiles.forEach((file) => { formData.append("files", file); })

        let parentMessage = getLastMessage()
        if (parentMessage) {
            formData.append('parentId', parentMessage.id)
        }
        let message_Obj = new UserMessage(messageContainer, text, formData.getAll('files'))

        if (parentMessage != undefined) {
            message_Obj.previousMessage = parentMessage
            parentMessage.nextMessage.push(message_Obj)
            parentMessage.currentNextMessage = message_Obj
        }
        else {
            let previousMessage = new UserMessage("", undefined, undefined)
            previousMessage.currentNextMessage = message_Obj
            previousMessage.nextMessage.push(message_Obj)
            message_Obj.previousMessage = previousMessage
        }

        //Edit Button Handler (user)
        let editBtn = messageContainer.querySelector('.edit');
        editBtn.addEventListener('click', (event) => {
            let filesToAdd = []
            editBtn.style.display = "none"
            let text_field = turnToTextField(message_Obj.obj.querySelector(".chat-message"))
            let currentMessage = message_Obj.previousMessage.currentNextMessage
            editEvents.dispatchEvent(new CustomEvent('stopEdit', { detail: { obj: message_Obj } }))

            //Remove file on delete button press
            let removeFile = (e) => removeFileWrapper(e, messageFileContainer, messageContainer)
            //Stop edit if any other edit is started
            function stopEdit(event = undefined) {
                if (!(event && event.detail.obj === message_Obj)) {
                    editEvents.removeEventListener('stopEdit', stopEdit)
                    hideTextBox(textBox, currentMessage, text_field, editBtn)
                    dismissFileEdits(messageFileContainer, currentMessage, messageContainer, removeFile)
                    hideFileBox(messageFileContainer, messageContainer)
                }
            }

            //Show and add listener to delete buttons on files
            showDltBtns(messageFileContainer, removeFile)

            //File Pasting
            text_field.addEventListener("paste", (e) => pasteFiles(e, messageContainer, messageFileContainer, messageFileWrapper, filesToAdd))

            // Enter || escape conntection
            text_field.addEventListener('keydown', async (event) => {
                if ((event.key === 'Enter' && !event.shiftKey) || event.key === 'Escape') {
                    event.preventDefault();
                    let files = filesToAdd.length | Array.from(messageFileWrapper.children).some(node => node.style.display !== "none")
                    if (!text_field.value.trim() && !files && event.key !== 'Escape') return;
                    editEvents.removeEventListener('stopEdit', stopEdit)
                    currentMessage = await finish_edit(event.key, event.ctrlKey, messageFileContainer, text_field, currentMessage, navigationDiv, removeFile, filesToAdd)
                    stopEdit()
                }
            })
            editEvents.addEventListener('stopEdit', stopEdit)
        })

        //Previous Message
        let previous = navigationDiv.querySelector('.previous')
        previous.addEventListener('click', (event) => { switchMessage(-1, textBox, message_Obj, editEvents, navigationDiv) })
        //Next Message
        let next = navigationDiv.querySelector('.next')
        next.addEventListener('click', (event) => { switchMessage(1, textBox, message_Obj, editEvents, navigationDiv) })

        // 2. Fetch requesrt to Python-backend (PROMPT)
        let [data, ai_response] = await requestAi(formData)
        if (!data) throw showError(ai_response)
        console.log(data)
        if (!data.error) {
            //Assign user message ID
            if (data.userMessageId !== undefined) {
                message_Obj.id = data.userMessageId
                message_Obj.nextMessage.push(ai_response)
                message_Obj.currentNextMessage = ai_response
            }
            else {
                console.error("No id given to user message ", data.userMessageId, data)
            }

            //Assign ai response ID
            if (data.aiMessageId !== undefined) {
                if (message_Obj.obj.style.display === 'none') {
                    ai_response.obj.style.display = 'none'
                }
                else {
                    setLastMessage(ai_response)
                }
                ai_response.id = data.aiMessageId
                ai_response.previousMessage = message_Obj
            }
            else {
                console.error("No id given to AI message ", data)
            }

            clearUserFiles()
        }
        else {
            console.log(data.error)
            messageContainer.remove()
            messageBox = undefined
            messageContainer = undefined
            textBox = undefined
            editBtn = undefined
            navigationDiv = undefined
            previous = undefined
            next = undefined
            message_Obj = undefined
        }
    }
    catch (err) {
        throw new Error(err)
    }
    finally {
        isSending = false
        syncSendButtonState()
    }
}

sendBtn.addEventListener('click', sendMessage);

userInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
});

function adjustInputSize() {
    userInput.rows = 1;
    const computedStyle = window.getComputedStyle(userInput);
    const lineHeight = parseInt(computedStyle.lineHeight);
    const totalHeight = userInput.scrollHeight - (parseInt(computedStyle.paddingTop) || 0) - (parseInt(computedStyle.paddingBottom) || 0);
    const currentLines = Math.floor(totalHeight / lineHeight);
    userInput.rows = Math.min(currentLines, 5);
    userInput.scrollTop = userInput.scrollHeight;
}
userInput.addEventListener('input', event => {
    adjustInputSize()
    syncSendButtonState()
});


//Clear Button - clears the whole conversation, both backend and frontend. Doesn't affect settings
clearBtn.addEventListener('click', () => {
    chatWindow.innerHTML = ``;
    setLastMessage(null)
    fetch('http://127.0.0.1:5000/api/chat/clear', {
        method: 'POST',
    });
});