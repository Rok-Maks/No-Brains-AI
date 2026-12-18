//Imports
import { setLastMessage } from "./globalVars.js"


export function turnToTextField(textBox, text = null) {
    //Get text from textBox
    let message_text = text || textBox.innerText

    //Hide message text
    textBox.innerText = ""

    //Create text field
    let text_field = document.createElement("textarea")
    text_field.className = "edit-box"
    text_field.value = message_text
    text_field.placeholder = "Write something..."
    textBox.append(text_field)
    text_field.focus()
    text_field.setSelectionRange(message_text.length, message_text.length);
    return text_field
}

const fileData = new WeakMap();
export function fitText(element) {
    if (!fileData.get(element)) fileData.set(element, element.innerHTML);

    let text = fileData.get(element)
    let dotIndex = text.lastIndexOf('.');
    const partA = text.slice(0, dotIndex - 1);
    const partB = text.slice(dotIndex - 1);
    var i = 1;
    while (element.scrollWidth > element.parentElement.clientWidth) {
        element.innerHTML = partA.slice(0, -i) + "..." + partB;
        i++;
    }
}

let classWhteList = ['navigation-buttons', 'loader']
export function renderLoading(message) {
    let loader = message.obj.querySelector('.loader')
    if (message.loading) {
        for (let child of message.obj.children) {
            if (!classWhteList.includes(child.className)) {
                child.style.display = 'none'
                if (loader) loader.style.removeProperty('display');
            }
        }
    }
    else {
        for (let child of message.obj.children) {
            if (!classWhteList.includes(child.className)) {
                child.style.removeProperty('display');
                if (loader) loader.style.display = 'none'
            }
        }
    }
}

export function updateCounter(oldMsg, newMsg, navigationDiv) {
    let counter = navigationDiv.querySelector('.counter')
    let previous = navigationDiv.querySelector('.previous')
    let next = navigationDiv.querySelector('.next')

    let currentMessage = newMsg.previousMessage.currentNextMessage
    renderLoading(currentMessage)

    let messageStack = currentMessage.previousMessage.nextMessage
    if (messageStack.length > 1) {
        let messageIndex = messageStack.indexOf(currentMessage)
        counter.innerHTML = (messageIndex + 1) + "/" + messageStack.length
        previous.style.visibility = 'visible'
        next.style.visibility = 'visible'
        if (messageIndex === 0) {
            previous.style.visibility = 'hidden'
        }
        else if (messageIndex === messageStack.length - 1) {
            next.style.visibility = 'hidden'
        }
        navigationDiv.style.visibility = 'visible'
    }
    else {
        navigationDiv.style.visibility = 'hidden'
    }

    if (currentMessage.nextMessage.length > 0) {
        let nextMessage = currentMessage.currentNextMessage || currentMessage.nextMessage[0]
        while (true) {
            nextMessage.obj.style.display = 'flex'
            renderLoading(nextMessage)
            if (nextMessage.nextMessage.length == 0) break
            nextMessage = nextMessage.currentNextMessage || nextMessage.nextMessage[0]
        }
        setLastMessage(nextMessage)
    }
    else {
        setLastMessage(currentMessage)
    }

    if (oldMsg && oldMsg.nextMessage) {
        let nextMessage = oldMsg.currentNextMessage || oldMsg.nextMessage[0]
        while (nextMessage) {
            if (nextMessage.obj) {
                nextMessage.obj.style.display = 'none'
            }
            if (!nextMessage.nextMessage) break
            nextMessage = nextMessage.currentNextMessage || nextMessage.nextMessage[0]
        }
    }
}


export function switchMessage(dir, textBox, message_Obj, editEvents, navigationDiv) {
    editEvents.dispatchEvent(new CustomEvent('stopEdit', { detail: { obj: undefined } }))
    let previousMessage = message_Obj.previousMessage
    if (previousMessage.nextMessage.length <= 1) return
    let oldMsg = previousMessage.currentNextMessage
    let oldMsgID = previousMessage.nextMessage.indexOf(oldMsg)
    if (oldMsgID + dir < 0 || oldMsg + dir > previousMessage.nextMessage.length - 1) return //0-1<0  9+1>10-1

    let newMsg = previousMessage.nextMessage[oldMsgID + dir]
    previousMessage.currentNextMessage = newMsg
    textBox.innerHTML = newMsg.text

    updateCounter(oldMsg, newMsg, navigationDiv)
}