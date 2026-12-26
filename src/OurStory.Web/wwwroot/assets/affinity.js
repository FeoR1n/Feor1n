document.querySelectorAll('[data-answer-form]').forEach(function (form) {
    var choices = Array.from(form.querySelectorAll('input[name="optionIndexes"]'));
    var textAnswer = form.querySelector('textarea[name="textAnswer"]');
    var fieldset = form.querySelector('fieldset');
    var error = form.querySelector('[data-answer-error]');

    function hasAnswer() {
        return choices.some(function (choice) { return choice.checked; })
            || Boolean(textAnswer && textAnswer.value.trim());
    }

    function clearError() {
        if (!hasAnswer()) return;
        fieldset && fieldset.classList.remove('has-error');
        textAnswer && textAnswer.classList.remove('has-error');
        if (error) error.hidden = true;
    }

    choices.forEach(function (choice) { choice.addEventListener('change', clearError); });
    textAnswer && textAnswer.addEventListener('input', clearError);
    form.addEventListener('submit', function (event) {
        if (hasAnswer()) return;
        event.preventDefault();
        fieldset && fieldset.classList.add('has-error');
        textAnswer && textAnswer.classList.add('has-error');
        if (error) error.hidden = false;
        if (textAnswer) textAnswer.focus();
        else choices[0] && choices[0].focus();
    });
});

// 先一次性读完所有回答的高度，再插入展开按钮，避免每条回答都重新排版。
const answers = Array.from(document.querySelectorAll('.reveal-answers strong, .history-answer > p, .waiting-state > p'));
answers.forEach(answer => answer.classList.add('answer-copy'));
const collapseHeight = answers.length && parseFloat(getComputedStyle(answers[0]).getPropertyValue('--answer-collapse-height'));
answers.filter(answer => collapseHeight && answer.scrollHeight > collapseHeight + 1).forEach(function (answer, index) {
    var answerId = answer.id || 'affinity-answer-' + index;
    answer.id = answerId;
    answer.classList.add('is-collapsed');

    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'answer-expand';
    button.setAttribute('aria-controls', answerId);
    button.setAttribute('aria-expanded', 'false');
    button.textContent = '展开全部 ↓';
    answer.insertAdjacentElement('afterend', button);

    button.addEventListener('click', function () {
        var collapsed = answer.classList.toggle('is-collapsed');
        button.setAttribute('aria-expanded', String(!collapsed));
        button.textContent = collapsed ? '展开全部 ↓' : '收起 ↑';
    });
});
