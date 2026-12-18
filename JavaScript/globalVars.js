//Last Message: UserMessages, AIMessages, complexUtils
let lastMessage = null
export function getLastMessage(){
    return lastMessage
}
export function setLastMessage(value){
    lastMessage = value
}



//User Files: fileHandling, UserMessages
let userFiles = []
export function getUserFiles(){
    return [...userFiles]
}
export function pushToUserFiles(value){
    userFiles.push(value)
}
export function clearUserFiles(){
    userFiles = []
}
export function setUserFiles(value){
    userFiles = value
}

//Message Edit Events: AIMessages, userMessages
export let editEvents = new EventTarget()