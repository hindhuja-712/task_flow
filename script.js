
const taskForm = document.getElementById("taskForm");
const taskContainer = document.getElementById("taskContainer");
const emptyState = document.getElementById("emptyState");

const totalTasksElement = document.getElementById("totalTasks");
const pendingTasksElement = document.getElementById("pendingTasks");
const completedTasksElement = document.getElementById("completedTasks");
const highPriorityTasksElement = document.getElementById("highPriorityTasks");

const progressRing = document.getElementById("progressRing");
const progressValue = document.getElementById("progressValue");
const progressMessage = document.getElementById("progressMessage");

const searchInput = document.getElementById("searchInput");
const priorityFilter = document.getElementById("priorityFilter");
const filterButtons = document.querySelectorAll(".filter-button");

const clearCompletedButton = document.getElementById("clearCompleted");
const themeToggle = document.getElementById("themeToggle");
const currentDate = document.getElementById("currentDate");

const toast = document.getElementById("toast");

let tasks = JSON.parse(localStorage.getItem("taskflowTasks")) || [];
let currentStatus = "all";
let editingTaskId = null;

/* Date */

const today = new Date();

currentDate.textContent = today.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
});

/* Utility functions */

function saveTasks() {
    localStorage.setItem("taskflowTasks", JSON.stringify(tasks));
}

function createId() {
    return Date.now().toString() + Math.random().toString(16).slice(2);
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}

function escapeHTML(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function formatDate(dateValue) {
    if (!dateValue) {
        return "No due date";
    }

    const date = new Date(dateValue + "T00:00:00");

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function isOverdue(task) {
    if (!task.dueDate || task.completed) {
        return false;
    }

    const todayDate = new Date();
    todayDate.setHours(0, 0, 0, 0);

    const dueDate = new Date(task.dueDate + "T00:00:00");

    return dueDate < todayDate;
}

/* Add task */

taskForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const title = document.getElementById("taskTitle").value.trim();
    const description = document.getElementById("taskDescription").value.trim();
    const priority = document.getElementById("taskPriority").value;
    const category = document.getElementById("taskCategory").value;
    const dueDate = document.getElementById("taskDueDate").value;

    if (!title) {
        showToast("Please enter a task title.");
        return;
    }

    const newTask = {
        id: createId(),
        title,
        description,
        priority,
        category,
        dueDate,
        completed: false,
        createdAt: new Date().toISOString()
    };

    tasks.unshift(newTask);

    saveTasks();
    taskForm.reset();

    renderTasks();
    updateStatistics();

    showToast("Task added successfully.");
});

/* Render tasks */

function renderTasks() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    const selectedPriority = priorityFilter.value;

    const filteredTasks = tasks.filter(task => {
        const matchesSearch =
            task.title.toLowerCase().includes(searchTerm) ||
            task.description.toLowerCase().includes(searchTerm) ||
            task.category.toLowerCase().includes(searchTerm);

        const matchesStatus =
            currentStatus === "all" ||
            (currentStatus === "pending" && !task.completed) ||
            (currentStatus === "completed" && task.completed);

        const matchesPriority =
            selectedPriority === "all" ||
            task.priority === selectedPriority;

        return matchesSearch && matchesStatus && matchesPriority;
    });

    taskContainer.innerHTML = "";

    if (filteredTasks.length === 0) {
        emptyState.style.display = "block";
        return;
    }

    emptyState.style.display = "none";

    filteredTasks.forEach(task => {
        const taskElement = document.createElement("div");

        taskElement.className = `task-item ${
            task.completed ? "completed" : ""
        }`;

        const priorityClass = `priority-${task.priority.toLowerCase()}`;
        const overdueClass = isOverdue(task) ? "overdue" : "";

        taskElement.innerHTML = `
            <button class="task-check"
                onclick="toggleTask('${task.id}')"
                aria-label="Mark task complete">
                ${
                    task.completed
                        ? '<i class="fa-solid fa-check"></i>'
                        : ""
                }
            </button>

            <div class="task-main">
                <h3 class="task-title">${escapeHTML(task.title)}</h3>

                ${
                    task.description
                        ? `<p class="task-description">
                            ${escapeHTML(task.description)}
                           </p>`
                        : ""
                }

                <div class="task-meta">
                    <span class="task-badge">
                        ${escapeHTML(task.category)}
                    </span>

                    <span class="task-badge ${priorityClass}">
                        ${escapeHTML(task.priority)} Priority
                    </span>

                    ${
                        task.dueDate
                            ? `<span class="task-due ${overdueClass}">
                                <i class="fa-regular fa-calendar"></i>
                                ${formatDate(task.dueDate)}
                               </span>`
                            : ""
                    }

                    ${
                        isOverdue(task)
                            ? `<span class="task-due overdue">
                                Overdue
                               </span>`
                            : ""
                    }
                </div>
            </div>

            <div class="task-actions">
                <button class="task-action"
                    onclick="openEditModal('${task.id}')"
                    aria-label="Edit task">
                    <i class="fa-solid fa-pen"></i>
                </button>

                <button class="task-action delete"
                    onclick="deleteTask('${task.id}')"
                    aria-label="Delete task">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        `;

        taskContainer.appendChild(taskElement);
    });
}

/* Toggle task */

function toggleTask(taskId) {
    tasks = tasks.map(task => {
        if (task.id === taskId) {
            return {
                ...task,
                completed: !task.completed
            };
        }

        return task;
    });

    saveTasks();
    renderTasks();
    updateStatistics();
}

/* Delete task */

function deleteTask(taskId) {
    tasks = tasks.filter(task => task.id !== taskId);

    saveTasks();
    renderTasks();
    updateStatistics();

    showToast("Task deleted.");
}

/* Statistics */

function updateStatistics() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const pending = total - completed;
    const highPriority = tasks.filter(
        task => task.priority === "High" && !task.completed
    ).length;

    totalTasksElement.textContent = total;
    pendingTasksElement.textContent = pending;
    completedTasksElement.textContent = completed;
    highPriorityTasksElement.textContent = highPriority;

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    progressValue.textContent = `${percentage}%`;

    progressRing.style.background = `
        conic-gradient(
            var(--primary) ${percentage * 3.6}deg,
            rgba(255, 255, 255, 0.08) ${percentage * 3.6}deg
        )
    `;

    if (total === 0) {
        progressMessage.textContent =
            "Start adding tasks to track your progress.";
    } else if (percentage === 100) {
        progressMessage.textContent =
            "Amazing! You completed all your tasks.";
    } else if (percentage >= 70) {
        progressMessage.textContent =
            "Great progress! Keep going.";
    } else {
        progressMessage.textContent =
            "Stay consistent and complete your tasks.";
    }
}

/* Filters */

filterButtons.forEach(button => {
    button.addEventListener("click", function () {
        filterButtons.forEach(item => {
            item.classList.remove("active");
        });

        this.classList.add("active");
        currentStatus = this.dataset.status;

        renderTasks();
    });
});

searchInput.addEventListener("input", renderTasks);
priorityFilter.addEventListener("change", renderTasks);

/* Clear completed */

clearCompletedButton.addEventListener("click", function () {
    const completedCount = tasks.filter(task => task.completed).length;

    if (completedCount === 0) {
        showToast("There are no completed tasks.");
        return;
    }

    tasks = tasks.filter(task => !task.completed);

    saveTasks();
    renderTasks();
    updateStatistics();

    showToast("Completed tasks cleared.");
});

/* Edit modal */

const editModalOverlay = document.getElementById("editModalOverlay");
const closeEditModalButton = document.getElementById("closeEditModal");
const editTaskForm = document.getElementById("editTaskForm");

function openEditModal(taskId) {
    const task = tasks.find(item => item.id === taskId);

    if (!task) {
        return;
    }

    editingTaskId = taskId;

    document.getElementById("editTaskTitle").value = task.title;
    document.getElementById("editTaskDescription").value = task.description;
    document.getElementById("editTaskPriority").value = task.priority;
    document.getElementById("editTaskCategory").value = task.category;
    document.getElementById("editTaskDueDate").value = task.dueDate;

    editModalOverlay.classList.add("show");
}

function closeEditModal() {
    editModalOverlay.classList.remove("show");
    editingTaskId = null;
}

closeEditModalButton.addEventListener("click", closeEditModal);

editModalOverlay.addEventListener("click", function (event) {
    if (event.target === editModalOverlay) {
        closeEditModal();
    }
});

editTaskForm.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!editingTaskId) {
        return;
    }

    tasks = tasks.map(task => {
        if (task.id === editingTaskId) {
            return {
                ...task,
                title: document.getElementById("editTaskTitle").value.trim(),
                description: document
                    .getElementById("editTaskDescription")
                    .value.trim(),
                priority: document.getElementById("editTaskPriority").value,
                category: document.getElementById("editTaskCategory").value,
                dueDate: document.getElementById("editTaskDueDate").value
            };
        }

        return task;
    });

    saveTasks();
    renderTasks();
    updateStatistics();
    closeEditModal();

    showToast("Task updated successfully.");
});

/* Footer popup content */

const footerModalOverlay = document.getElementById("footerModalOverlay");
const closeFooterModalButton = document.getElementById("closeFooterModal");
const footerModalOkay = document.getElementById("footerModalOkay");
const footerModalTitle = document.getElementById("footerModalTitle");
const footerModalContent = document.getElementById("footerModalContent");
const footerModalIcon = document.getElementById("footerModalIcon");

const footerPages = {
    about: {
        title: "About TaskFlow",
        icon: "fa-solid fa-circle-info",
        content: `
            <p>
                <strong>TaskFlow</strong> is a simple personal task management
                application created to help users organize their daily work.
            </p>

            <h3>What can you do with TaskFlow?</h3>

            <ul>
                <li>Create and manage daily tasks.</li>
                <li>Set task priorities and categories.</li>
                <li>Add descriptions and due dates.</li>
                <li>Track pending and completed tasks.</li>
                <li>Search and filter your tasks.</li>
                <li>Store tasks directly in your browser.</li>
            </ul>

            <p>
                TaskFlow is designed with a clean glassmorphism interface
                to make task management simple and enjoyable.
            </p>
        `
    },

    privacy: {
        title: "Privacy Policy",
        icon: "fa-solid fa-shield-halved",
        content: `
            <p>
                TaskFlow respects your privacy and is designed for personal
                task management.
            </p>

            <h3>Local Storage</h3>

            <p>
                Your tasks are stored locally in your browser using
                LocalStorage. The task information is not automatically
                sent to an external server.
            </p>

            <h3>Your Responsibility</h3>

            <p>
                Clearing your browser storage or using certain browser
                cleanup tools may remove your saved tasks.
            </p>

            <h3>Personal Information</h3>

            <p>
                TaskFlow does not require you to create an account or submit
                personal information to use the basic task management features.
            </p>
        `
    },

    terms: {
        title: "Terms & Conditions",
        icon: "fa-solid fa-file-contract",
        content: `
            <p>
                By using TaskFlow, you agree to use the application responsibly
                and only for lawful personal or educational purposes.
            </p>

            <h3>Application Usage</h3>

            <p>
                You may create, edit, complete and delete tasks according to
                your own requirements.
            </p>

            <h3>Data Responsibility</h3>

            <p>
                Since tasks are stored in your browser, you are responsible
                for keeping backups of important information.
            </p>

            <h3>Availability</h3>

            <p>
                TaskFlow is provided as a personal project. Features may be
                updated, changed or improved in the future.
            </p>
        `
    },

    security: {
        title: "Security",
        icon: "fa-solid fa-lock",
        content: `
            <p>
                TaskFlow uses browser-based storage for saving your tasks.
            </p>

            <h3>How your data is stored</h3>

            <p>
                Task information is saved in the LocalStorage of your current
                browser and device.
            </p>

            <h3>Important Note</h3>

            <p>
                Anyone who can access your browser profile or device may be
                able to access locally stored tasks. Avoid storing confidential
                passwords, financial details or sensitive information in tasks.
            </p>

            <h3>Safe Usage</h3>

            <p>
                Keep your device protected and avoid using TaskFlow on
                untrusted public computers for private information.
            </p>
        `
    },

    help: {
        title: "Help Center",
        icon: "fa-solid fa-circle-question",
        content: `
            <h3>How to add a task?</h3>

            <p>
                Enter a title, description, priority, category and due date.
                Then click the <strong>Add Task</strong> button.
            </p>

            <h3>How to complete a task?</h3>

            <p>
                Click the checkbox beside the task. The task will be marked
                as completed.
            </p>

            <h3>How to edit a task?</h3>

            <p>
                Click the pencil icon on the task, update the details and
                select <strong>Save Changes</strong>.
            </p>

            <h3>How to delete a task?</h3>

            <p>
                Click the trash icon beside the task you want to remove.
            </p>

            <h3>How to remove completed tasks?</h3>

            <p>
                Click the <strong>Clear Completed</strong> button in the
                My Tasks section.
            </p>
        `
    },

    faq: {
        title: "Frequently Asked Questions",
        icon: "fa-solid fa-comments",
        content: `
            <h3>1. Are my tasks saved automatically?</h3>

            <p>
                Yes. TaskFlow saves your tasks automatically in your browser
                using LocalStorage.
            </p>

            <h3>2. Will my tasks remain after refreshing the page?</h3>

            <p>
                Yes. Your tasks should remain available after refreshing the
                page as long as your browser storage is not cleared.
            </p>

            <h3>3. Can I edit an existing task?</h3>

            <p>
                Yes. Click the pencil icon on any task to edit its title,
                description, priority, category or due date.
            </p>

            <h3>4. Can I mark a task as completed?</h3>

            <p>
                Yes. Click the checkbox displayed beside the task.
            </p>

            <h3>5. Can I search for a task?</h3>

            <p>
                Yes. Use the search box in the My Tasks section to search
                by title, description or category.
            </p>

            <h3>6. Can I filter tasks by priority?</h3>

            <p>
                Yes. You can filter tasks by High, Medium or Low priority.
            </p>

            <h3>7. Where are my tasks stored?</h3>

            <p>
                Your tasks are stored locally in your browser using
                LocalStorage.
            </p>

            <h3>8. What happens if I clear browser data?</h3>

            <p>
                Clearing browser storage may permanently remove your saved
                TaskFlow tasks.
            </p>
        `
    },

    contact: {
        title: "Contact Us",
        icon: "fa-solid fa-envelope",
        content: `
            <p>
                Do you have a question, suggestion or issue with TaskFlow?
                You can contact the developer through email.
            </p>

            <h3>Developer</h3>

            <p>
                <strong>Hindhuja G.</strong><br>
                B.E. Electronics and Communication Engineering<br>
                Bannari Amman Institute of Technology
            </p>

            <h3>Email</h3>

            <p>
                <a href="mailto:hindhuja0712@gmail.com">
                    hindhuja0712@gmail.com
                </a>
            </p>

            <p>
                Please include a clear subject and explain your question
                or issue in the email.
            </p>
        `
    },

    feedback: {
        title: "Share Your Feedback",
        icon: "fa-solid fa-message",
        content: `
            <p>
                Your feedback helps improve TaskFlow and makes the application
                more useful.
            </p>

            <h3>You can share feedback about:</h3>

            <ul>
                <li>Design and user interface.</li>
                <li>Task management features.</li>
                <li>Performance and usability.</li>
                <li>New features you would like to see.</li>
                <li>Errors or unexpected behavior.</li>
            </ul>

            <h3>Send Feedback</h3>

            <p>
                Send your suggestions to:
            </p>

            <p>
                <a href="mailto:hindhuja0712@gmail.com?subject=TaskFlow Feedback">
                    hindhuja0712@gmail.com
                </a>
            </p>
        `
    }
};

function openFooterModal(pageName) {
    const page = footerPages[pageName];

    if (!page) {
        return;
    }

    footerModalTitle.textContent = page.title;
    footerModalContent.innerHTML = page.content;

    footerModalIcon.innerHTML = `<i class="${page.icon}"></i>`;

    footerModalOverlay.classList.add("show");
    document.body.style.overflow = "hidden";
}

function closeFooterModal() {
    footerModalOverlay.classList.remove("show");
    document.body.style.overflow = "";
}

closeFooterModalButton.addEventListener("click", closeFooterModal);
footerModalOkay.addEventListener("click", closeFooterModal);

footerModalOverlay.addEventListener("click", function (event) {
    if (event.target === footerModalOverlay) {
        closeFooterModal();
    }
});

/* Escape key closes popups */

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
        closeFooterModal();
        closeEditModal();
    }
});

/* Theme toggle */

const savedTheme = localStorage.getItem("taskflowTheme");

if (savedTheme === "light") {
    document.body.classList.add("light-mode");
    themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
}

themeToggle.addEventListener("click", function () {
    document.body.classList.toggle("light-mode");

    const isLight = document.body.classList.contains("light-mode");

    localStorage.setItem("taskflowTheme", isLight ? "light" : "dark");

    themeToggle.innerHTML = isLight
        ? '<i class="fa-solid fa-sun"></i>'
        : '<i class="fa-solid fa-moon"></i>';
});

/* Initial render */

renderTasks();
updateStatistics();