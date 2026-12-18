//Imports
import { updateCounter, turnToTextField, switchMessage, renderLoading } from "./complexUtils.js";
import { setLastMessage, editEvents } from "./globalVars.js";

//Elements
const chatWindow = document.getElementById('chat-window');
const aiMsgTmp = document.getElementById('ai-message-template');

//Variables
let navigation_HTML = `
<button class="previous"><b>&#10094;</b></button>
<p class="counter">1/2</p>
<button class="next"><b>&#10095;</b></button>
`

//Class
class AIMessage {
    constructor(obj, text = "", rawText) {
        this.obj = obj
        this.text = text
        this.rawText = rawText
        this.nextMessage = []
        this.loading = false
    }

    async edit(newText) {
        let formData = new FormData()
        formData.append('message', newText)
        formData.append('role', "assistant")
        try {
            const response = await fetch(`http://127.0.0.1:5000/api/chat/edit/${this.id}`, {
                method: 'PUT',
                body: formData
            });
            this.rawText = newText
        }
        catch (error) {
            console.log(error)
        }
    }

    clone() {
        let clone = new AIMessage(this.obj, this.text, this.rawText)
        clone.nextMessage = this.nextMessage
        clone.previousMessage = this.previousMessage
        return clone
    }
}

//Functions
function addLoader() {
    const text = 'Loading...'
    const delay = 0.12
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'loader';
    for (let i = 0; i < text.length; i++) {
        let char = text[i]
        loadingDiv.insertAdjacentHTML('beforeend', `<b><span class='dot' style="animation-delay: ${0 + delay * i}s;">${char}</span></b>`)
    }
    chatWindow.append(loadingDiv);
    return loadingDiv
}

function editMessage(ai_response, editBtn, textBox) {
    //Check id
    if (ai_response.id === undefined) {
        console.log("This message doesn't have an id! It can't be edited")
        return
    }


    //Create text field
    editBtn.style.display = "none"
    let rawText = ai_response.rawText
    let text_field = turnToTextField(textBox, rawText)

    //Stop edit if any other edit is started
    editEvents.dispatchEvent(new CustomEvent('stopEdit', { detail: { obj: ai_response } }))
    function stopEdit(event) {
        if (event.detail.obj !== ai_response) {
            textBox.innerHTML = marked.parse(ai_response.rawText).trim()
            ai_response.text = marked.parse(ai_response.rawText).trim()
            text_field.remove()
            editBtn.style.display = "flex"
            editEvents.removeEventListener('stopEdit', stopEdit)
        }
    }

    // Enter || escape conntection
    text_field.addEventListener('keydown', async (event) => {
        if ((event.key === 'Enter' && !event.shiftKey) || event.key === 'Escape') {
            event.preventDefault();
            editEvents.removeEventListener('stopEdit', stopEdit)
            if (event.key === 'Enter') {
                text_field.disabled = true;
                await ai_response.edit(text_field.value);
            }
            console.log(ai_response.rawText)
            textBox.innerHTML = marked.parse(ai_response.rawText).trim()
            ai_response.text = marked.parse(ai_response.rawText).trim()
            text_field.remove()
            editBtn.style.display = "flex"
        }
    })



    editEvents.addEventListener('stopEdit', stopEdit)
}


async function rerollMessage(ai_response, textBox, navigationDiv) {
    editEvents.dispatchEvent(new CustomEvent('stopEdit', { detail: { obj: undefined } }))

    //Check id
    if (ai_response.id === undefined) {
        console.log("This message doesn't have an id! It can't be edited")
        return
    }

    let newMessage = ai_response.clone()
    newMessage.nextMessage = []
    newMessage.loading = true
    let oldMessage = newMessage.previousMessage.currentNextMessage
    newMessage.previousMessage.nextMessage.push(newMessage)
    newMessage.previousMessage.currentNextMessage = newMessage
    updateCounter(oldMessage, newMessage, navigationDiv)

    let loading_container = newMessage.obj
    renderLoading(newMessage)
    let loader = addLoader()
    loading_container.insertAdjacentElement('beforeend', loader)

    await new Promise((r) => setTimeout(r, 2 * 1000))

    let response = await fetch(`http://127.0.0.1:5000/api/chat/reroll/${ai_response.id}`, {
        method: 'POST'
    });
    let data = await response.json();
    if (data.error) {
        console.log(data.error)
        return
    }

    let reply = marked.parse(data.reply).trim()
    let newId = data.newId

    newMessage.text = reply
    newMessage.rawText = data.reply
    newMessage.id = newId
    newMessage.loading = false
    loader.remove()

    if (newMessage.previousMessage.currentNextMessage === newMessage) {
        renderLoading(newMessage)
        textBox.innerHTML = reply;
    }
    // setLastMessage(newMessage)
    updateCounter(oldMessage, newMessage, navigationDiv)
}



//Main Body
export async function requestAi(formData) {
    let loader = addLoader(chatWindow)
    try {
        const response = await fetch('http://127.0.0.1:5000/api/chat/prompt', {
            method: 'POST',
            body: formData
        });
        if (!response.ok) {
            return [false, response]
            // throw new Error(response.statusText, response.status)
        }

        let data = await response.json();
        if (!data.error) {
            let reply = marked.parse(data.reply).trim()

            let template = aiMsgTmp.content.cloneNode(true)
            let messageContainer = template.querySelector('.ai-answer')
            let textBox = messageContainer.querySelector('.chat-message')
            let navigationDiv = messageContainer.querySelector('.navigation-buttons')

            // Display AI response
            textBox.innerHTML = reply;
            const copy = template.querySelector('.copy')
            copy.addEventListener('click', (event) => {
                const text = textBox.innerText.slice(4);
                navigator.clipboard.writeText(text);
            })

            let ai_response = new AIMessage(messageContainer, reply, data.reply)

            //Edit button
            let editBtn = template.querySelector('.edit')
            editBtn.addEventListener('click', () => editMessage(ai_response, editBtn, textBox))
            //Reroll
            let reroll = template.querySelector('.reroll')
            reroll.addEventListener('click', () => rerollMessage(ai_response, textBox, navigationDiv))
            //Previous Message
            let previous = navigationDiv.querySelector('.previous')
            previous.addEventListener('click', (event) => { switchMessage(-1, textBox, ai_response, editEvents, navigationDiv) })
            //Next Message
            let next = navigationDiv.querySelector('.next')
            next.addEventListener('click', (event) => { switchMessage(1, textBox, ai_response, editEvents, navigationDiv) })

            chatWindow.append(template);
            chatWindow.scrollTop = chatWindow.scrollHeight;
            return [data, ai_response]
        }
        else {
            console.log(data.error)
            return [data, '']
        }
    }
    catch (err) {
        console.error(err)
        return [false, err]
    }
    finally {
        loader.remove()
    }
}