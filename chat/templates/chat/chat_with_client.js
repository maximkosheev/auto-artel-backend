function urlToHRef(text) {
    const exp = /(\b(https?):\/\/[-A-Z0-9+&@#\/%?=~_|!:,.;]*[-A-Z0-9+&@#\/%=~_|])/ig;
    return escapeHtml(String(text)).replace(exp, "<a href='$1' target='_blank'>$1</a>")
}

function escapeHtml(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function createMessageElement(message) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${message.is_manager ? 'manager-message' : 'client-message'}`;
    messageDiv.dataset.messageId = message.id;

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    if (isMessageDeleted(message)) {
        contentDiv.classList.add('deleted-message');
    }

    if (message.reply_to) {
        const quoteDiv = document.createElement('div');
        quoteDiv.className = 'message-reply-quote';
        quoteDiv.textContent = truncateText(message.reply_to.text, 30);
        quoteDiv.onclick = (e) => {
            e.stopPropagation();
            scrollToMessage(message.reply_to.id);
        }
        contentDiv.appendChild(quoteDiv);
    }

    const mediaReferences = Array.isArray(message.media) ? message.media : [];
    if (mediaReferences.length > 0) {
        const mediaDiv = document.createElement('div');
        mediaDiv.className = 'message-media';
        mediaDiv.style.gridTemplateColumns = mediaReferences.length === 1 ? '100px' : 'repeat(2, 100px)';

        mediaReferences.forEach((reference, index) => {
            const imageUrl = getMediaUrl(reference);
            if (!imageUrl) return;

            const photoButton = document.createElement('button');
            photoButton.type = 'button';
            photoButton.className = 'message-photo';
            if (mediaReferences.length > 1 && mediaReferences.length % 2 === 1 && index === mediaReferences.length - 1) {
                photoButton.classList.add('message-photo-wide');
            }
            photoButton.setAttribute('aria-label', `Открыть фотографию ${index + 1}`);

            const image = document.createElement('img');
            image.src = imageUrl;
            image.alt = `Фотография ${index + 1}`;
            photoButton.appendChild(image);
            photoButton.addEventListener('click', () => openPhotoViewer(imageUrl, image.alt));
            mediaDiv.appendChild(photoButton);
        });

        if (mediaDiv.childElementCount > 0) {
            contentDiv.appendChild(mediaDiv);
        }
    }

    const textDiv = document.createElement('div');
    textDiv.className = 'message-text';
    textDiv.innerHTML = urlToHRef(message.text);
    contentDiv.appendChild(textDiv);

    const timeDiv = document.createElement('div');
    timeDiv.className = 'message-time';
    if (isMessageDeleted(message)) {
         contentDiv.classList.add('deleted-message');
         timeDiv.textContent = 'удалено ' + message.deleted;
    } else if (isMessageEdited(message)) {
         contentDiv.classList.add('edited-message');
         timeDiv.textContent = 'изменено ' + message.edited;
    } else {
         timeDiv.textContent = message.created;
    }
    contentDiv.appendChild(timeDiv);

    messageDiv.appendChild(contentDiv);

    messageDiv.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        showContextMenu(e, message);
    });

    return messageDiv;
}

function getMediaUrl(reference) {
    if (typeof reference !== 'string' || !reference || reference.includes('\\')) return null;
    const pathSegments = reference.split('/');
    if (pathSegments.some(segment => !segment || segment === '.' || segment === '..')) return null;

    const prefix = mediaUrl.endsWith('/') ? mediaUrl : `${mediaUrl}/`;
    return prefix + pathSegments.map(segment => encodeURIComponent(segment)).join('/');
}

function openPhotoViewer(imageUrl, altText) {
    let viewer = document.getElementById('chatPhotoViewer');
    if (!viewer) {
        viewer = document.createElement('div');
        viewer.id = 'chatPhotoViewer';
        viewer.className = 'chat-photo-viewer';
        viewer.setAttribute('role', 'dialog');
        viewer.setAttribute('aria-modal', 'true');
        viewer.tabIndex = -1;

        const image = document.createElement('img');
        image.className = 'chat-photo-viewer-image';
        viewer.appendChild(image);
        viewer.addEventListener('click', closePhotoViewer);
        document.addEventListener('keydown', handlePhotoViewerKeydown);
        document.body.appendChild(viewer);
    }

    const viewerImage = viewer.querySelector('img');
    viewerImage.src = imageUrl;
    viewerImage.alt = altText;
    viewer.hidden = false;
    viewer.focus();
}

function closePhotoViewer() {
    const viewer = document.getElementById('chatPhotoViewer');
    if (viewer) {
        viewer.hidden = true;
        viewer.querySelector('img').removeAttribute('src');
    }
}

function handlePhotoViewerKeydown(event) {
    if (event.key === 'Escape') closePhotoViewer();
}

function sendMessage() {
    const messageInput = document.getElementById("messageInput");
    const messageText = messageInput.value.trim();

    if (!messageText) {
        return;
    }

    if (editingMessage) {
        send_status = sendToWS({
            action: 'edit_message',
            client_id: selected_client_id,
            message_id: editingMessage.id,
            text: messageText
        });
        if (send_status) {
            cancelEdit();
            messageInput.value = '';
        }
    } else {
        send_status = sendToWS({
            action: 'send_message',
            client_id: selected_client_id,
            text: messageText,
            reply_to_id: replyToMessage ? replyToMessage.id : null
        })
        if (send_status) {
            cancelReply();
            messageInput.value = '';
        }
    }
}

function replayMessage() {
    if (!contextMenuMessage) return;
    if (isMessageDeleted(contextMenuMessage)) {
        showError('Вы не можете ответить на удаленное сообщение');
        return;
    }
    replyToMessage = contextMenuMessage;
    document.getElementById('replyText').textContent = 'В ответ на: ' + truncateText(replyToMessage.text, 50);
    document.getElementById('replyIndicator').classList.add('show');
    document.getElementById('messageInput').focus();
    document.getElementById('contextMenu').classList.remove('show');
}

function editMessage() {
    if (!contextMenuMessage) return;
    editingMessage = contextMenuMessage;

    document.getElementById('messageInput').value = editingMessage.text;
    document.getElementById('editText').textContent = 'Редактирование: ' + truncateText(editingMessage.text, 50);
    document.getElementById('editIndicator').classList.add('show');
    document.getElementById('messageInput').focus();
    document.getElementById('contextMenu').classList.remove('show');
}

function showError(text) {
    modalDiv = document.getElementById('errorModal');
    modalText = document.getElementById('errorText');

    dialog = new bootstrap.Modal(modalDiv, {keyboard: false});
    modalText.textContent = text
    dialog.show();
}

function handleNewMessage(message) {
    if (selected_client_id == message.client_id) {
        const messageElement = createMessageElement(message);
        messagesContainer.appendChild(messageElement);
        scrollToBottom();
    }
}

function handleEditMessage(message) {
    if (selected_client_id == message.client_id) {
        textDiv = document.querySelector(`[data-message-Id="${message.id}"]>div.message-content>div.message-text`);
        timeDiv = document.querySelector(`[data-message-Id="${message.id}"]>div.message-content>div.message-time`);
        if (textDiv && timeDiv) {
            textDiv.textContent = message.text;
            timeDiv.textContent = 'изменено ' + message.edited;
        }
    }
}

function cancelReply() {
    replyToMessage = null;
    document.getElementById('replyIndicator').classList.remove('show');
}

function cancelEdit() {
    editingMessage = null;
    document.getElementById('messageInput').value = '';
    document.getElementById('editIndicator').classList.remove('show');
    document.getElementById('sendButton').textContent = 'Send';
}

function scrollToMessage(messageId) {
    messageElement = document.querySelector(`[data-message-Id="${messageId}"]`);
    if (messageElement) {
        messageElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        messageElement.classList.add('highlighted');
        setTimeout(() => {
            messageElement.classList.remove('highlighted');
        }, 1000);
    }
}

function scrollToBottom() {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function showContextMenu(event, message) {
    event.stopPropagation();
    contextMenuMessage = message;

    const contextMenu = document.getElementById('contextMenu');
    const replyMenuItem = document.getElementById('replyMenuItem');
    const editMenuItem = document.getElementById('editMenuItem');

    // Show/hide edit and delete options for manager messages only
    if (message.is_manager) {
        editMenuItem.style.display = 'block';
    } else {
        if (isMessageDeleted(message)) {
            replyMenuItem.classList.add('disabled');
        } else {
            replyMenuItem.classList.remove('disabled');
        }
        editMenuItem.style.display = 'none';
    }

    contextMenu.style.left = event.clientX + 'px';
    contextMenu.style.top = event.clientY + 'px';
    contextMenu.classList.add('show');
}

function truncateText(text, maxLen) {
    if (!text) return '';
    if (text.length <= maxLen) return text;
    return text.substring(0, maxLen - 1) + '…';
}

function isMessageEdited(message) {
    return message.edited && message.edited.length > 0;
}

function isMessageDeleted(message) {
    return message.deleted && message.deleted.length > 0;
}
