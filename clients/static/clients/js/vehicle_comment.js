document.querySelectorAll('.vehicle-comment-editor').forEach((editor) => {
    const display = editor.querySelector('.vehicle-comment-text');
    const editButton = editor.querySelector('.vehicle-comment-edit');
    const form = editor.querySelector('.vehicle-comment-form');
    const input = editor.querySelector('.vehicle-comment-input');
    const cancelButton = editor.querySelector('.vehicle-comment-cancel');
    const submitButton = form.querySelector('[type="submit"]');
    const errorMessage = editor.querySelector('.vehicle-comment-error');
    const csrfToken = form.elements.csrfmiddlewaretoken.value;

    editButton.addEventListener('click', () => {
        input.value = display.textContent;
        errorMessage.hidden = true;
        display.parentElement.classList.add('d-none');
        form.classList.remove('d-none');
        input.focus();
    });

    cancelButton.addEventListener('click', () => {
        errorMessage.hidden = true;
        form.classList.add('d-none');
        display.parentElement.classList.remove('d-none');
    });

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        submitButton.disabled = true;
        errorMessage.hidden = true;

        try {
            const response = await fetch(editor.dataset.commentUrl, {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
                    'X-CSRFToken': csrfToken,
                },
                body: new URLSearchParams({comment: input.value}),
            });
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || 'Не удалось сохранить комментарий.');
            }

            display.textContent = result.comment;
            form.classList.add('d-none');
            display.parentElement.classList.remove('d-none');
        } catch (error) {
            errorMessage.textContent = error.message || 'Не удалось сохранить комментарий.';
            errorMessage.hidden = false;
        } finally {
            submitButton.disabled = false;
        }
    });
});
