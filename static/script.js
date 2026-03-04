const BASE_URL = "http://127.0.0.1:5000";

function signup() {
    fetch(BASE_URL + "/signup", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
            username: document.getElementById("username").value,
            email: document.getElementById("email").value,
            password: document.getElementById("password").value
        })
    })
    .then(res => res.json())
    .then(data => {
        alert(data.message || data.error);
        if (data.token) {
            localStorage.setItem("token", data.token);
            window.location.href = "/dashboard_page";
        }
    });
}

function login() {
    fetch(BASE_URL + "/login", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
            email: document.getElementById("email").value,
            password: document.getElementById("password").value
        })
    })
    .then(res => res.json())
    .then(data => {
        alert(data.message || data.error);
        if (data.token) {
            localStorage.setItem("token", data.token);
            window.location.href = "/dashboard_page";
        }
    });
}

function logout() {
    localStorage.removeItem("token");
    window.location.href = "/login_page.";
}

function createTask() {
    fetch(BASE_URL + "/create_task", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + localStorage.getItem("token")

        },
        body: JSON.stringify({
            title: document.getElementById("title").value,
            description: document.getElementById("description").value,
            duedate: document.getElementById("duedate").value,
            priority: document.getElementById("priority").value,
            status: document.getElementById("status").value
        })
    })
    .then(res => res.json())
    .then(data => {
        alert(data.message || data.error);
        loadTasks();
    });
}

function loadTasks() {
    fetch(BASE_URL + "/get_task", {
        headers: {
            "Authorization": "Bearer " + localStorage.getItem("token")

        }
    })
    .then(res => res.json())
    .then(tasks => {
        const list = document.getElementById("taskList");
        list.innerHTML = "";
        tasks.forEach(task => {
            list.innerHTML += `
                <div class="task">
                    <b>${task.title}</b><br>
                    ${task.description}<br>
                    Due: ${task.duedate}<br>
                    Priority: ${task.priority}<br>
                    Status: ${task.status}<br>
                    <button onclick="deleteTask(${task.task_id})">Delete</button>
                </div>
            `;
        });
    });
}

function deleteTask(id) {
    fetch(BASE_URL + "/delete_apply/" + id, {
        method: "DELETE",
        headers: {
            "Authorization": "Bearer " + localStorage.getItem("token")

        }
    })
    .then(res => res.json())
    .then(data => {
        alert(data.message || data.error);
        loadTasks();
    });
}


