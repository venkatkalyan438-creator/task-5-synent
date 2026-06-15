const TASKS_KEY = 'tasks_v1'

const taskForm = document.getElementById('task-form')
const taskInput = document.getElementById('task-input')
const taskList = document.getElementById('task-list')
const taskCount = document.getElementById('task-count')
const clearCompletedBtn = document.getElementById('clear-completed')
const filterButtons = Array.from(document.querySelectorAll('.filter-btn'))
let activeFilter = 'all'

function loadTasks(){
  try{
    const raw = localStorage.getItem(TASKS_KEY)
    return raw ? JSON.parse(raw) : []
  }catch(e){
    console.error('Failed to parse tasks', e)
    return []
  }
}

function saveTasks(tasks){
  localStorage.setItem(TASKS_KEY, JSON.stringify(tasks))
}

function createTaskElement(task){
  const li = document.createElement('li')
  li.className = 'task-item'
  li.draggable = true
  li.dataset.id = task.id

  const left = document.createElement('div')
  left.className = 'task-left'

  const checkbox = document.createElement('input')
  checkbox.type = 'checkbox'
  checkbox.checked = !!task.completed
  checkbox.setAttribute('aria-label', 'Mark task completed')

  const span = document.createElement('span')
  span.className = 'task-text'
  if(task.completed) span.classList.add('completed')
  span.textContent = task.text

  left.appendChild(checkbox)
  left.appendChild(span)

  const actions = document.createElement('div')
  actions.className = 'task-actions'

  const edit = document.createElement('button')
  edit.type = 'button'
  edit.className = 'edit-btn'
  edit.textContent = 'Edit'

  const del = document.createElement('button')
  del.type = 'button'
  del.className = 'delete-btn'
  del.textContent = 'Delete'

  actions.appendChild(edit)
  actions.appendChild(del)

  li.appendChild(left)
  li.appendChild(actions)
  checkbox.addEventListener('change', ()=>{
    toggleTask(task.id)
  })

  edit.addEventListener('click', ()=>{
    startTaskEdit(task, span)
  })

  del.addEventListener('click', ()=>{
    deleteTask(task.id)
  })

  li.addEventListener('dragstart', e=>{
    e.dataTransfer.setData('text/plain', task.id)
    li.classList.add('dragging')
  })

  li.addEventListener('dragend', ()=>{
    li.classList.remove('dragging')
  })

  li.addEventListener('dragover', e=>{
    e.preventDefault()
    li.classList.add('drag-over')
  })

  li.addEventListener('dragleave', ()=>{
    li.classList.remove('drag-over')
  })

  li.addEventListener('drop', e=>{
    e.preventDefault()
    li.classList.remove('drag-over')
    const draggedId = Number(e.dataTransfer.getData('text/plain'))
    reorderTask(draggedId, task.id)
  })

  return li
}

function renderTasks(){
  const tasks = loadTasks()
  let visibleTasks = tasks
  if(activeFilter === 'active'){
    visibleTasks = tasks.filter(t=>!t.completed)
  } else if(activeFilter === 'completed'){
    visibleTasks = tasks.filter(t=>t.completed)
  }
  taskList.innerHTML = ''
  if(visibleTasks.length === 0){
    const empty = document.createElement('p')
    empty.style.color = '#6b7280'
    empty.textContent = activeFilter === 'completed'
      ? 'No completed tasks yet.'
      : activeFilter === 'active'
      ? 'No active tasks yet.'
      : 'No tasks yet — add one above.'
    taskList.appendChild(empty)
    updateTaskCount(tasks)
    clearCompletedBtn.disabled = !tasks.some(t=>t.completed)
    return
  }
    const empty = document.createElement('p')
    empty.style.color = '#6b7280'
    empty.textContent = 'No tasks yet — add one above.'
    taskList.appendChild(empty)
    return
  }

  visibleTasks.forEach(t=>{
    const el = createTaskElement(t)
    taskList.appendChild(el)
  })
  updateTaskCount(tasks)
  clearCompletedBtn.disabled = !tasks.some(t=>t.completed)
}

function setFilter(filter){
  activeFilter = filter
  filterButtons.forEach(btn=>{
    btn.classList.toggle('active', btn.dataset.filter === filter)
  })
  renderTasks()
}

function updateTaskCount(tasks){
  const count = tasks.length
  taskCount.textContent = `${count} task${count === 1 ? '' : 's'}`
}

function clearCompletedTasks(){
  const tasks = loadTasks().filter(t=>!t.completed)
  saveTasks(tasks)
  renderTasks()
}

function addTask(text){
  const trimmed = text.trim()
  if(!trimmed){
    taskInput.classList.add('input-error')
    return
  }
  taskInput.classList.remove('input-error')
  const tasks = loadTasks()
  const task = {id: Date.now(), text: trimmed, completed:false}
  tasks.unshift(task)
  saveTasks(tasks)
  renderTasks()
}

function deleteTask(id){
  let tasks = loadTasks()
  tasks = tasks.filter(t=>t.id !== id)
  saveTasks(tasks)
  renderTasks()
}

function toggleTask(id){
  const tasks = loadTasks()
  const idx = tasks.findIndex(t=>t.id===id)
  if(idx===-1) return
  tasks[idx].completed = !tasks[idx].completed
  saveTasks(tasks)
  renderTasks()
}

function saveTaskText(id, text){
  const tasks = loadTasks()
  const idx = tasks.findIndex(t=>t.id===id)
  if(idx===-1) return
  tasks[idx].text = text.trim()
  saveTasks(tasks)
  renderTasks()
}

function reorderTask(draggedId, targetId){
  const tasks = loadTasks()
  const draggedIndex = tasks.findIndex(t=>t.id===draggedId)
  const targetIndex = tasks.findIndex(t=>t.id===targetId)
  if(draggedIndex === -1 || targetIndex === -1 || draggedIndex === targetIndex) return
  const [dragged] = tasks.splice(draggedIndex, 1)
  tasks.splice(targetIndex, 0, dragged)
  saveTasks(tasks)
  renderTasks()
}

function startTaskEdit(task, textElement){
  const input = document.createElement('input')
  input.type = 'text'
  input.className = 'task-edit-input'
  input.value = task.text
  input.setAttribute('aria-label', 'Edit task')

  textElement.replaceWith(input)
  input.focus()
  input.setSelectionRange(task.text.length, task.text.length)

  const finishEdit = () => {
    const trimmed = input.value.trim()
    if(trimmed){
      saveTaskText(task.id, trimmed)
    } else {
      input.classList.add('input-error')
    }
  }

  input.addEventListener('keydown', e=>{
    if(e.key === 'Enter'){
      finishEdit()
    }
    if(e.key === 'Escape'){
      renderTasks()
    }
  })

  input.addEventListener('blur', ()=>{
    finishEdit()
  })
}

taskForm.addEventListener('submit', e=>{
  e.preventDefault()
  addTask(taskInput.value)
  if(taskInput.value.trim()){
    taskInput.value = ''
  }
  taskInput.focus()
})

taskInput.addEventListener('input', ()=>{
  taskInput.classList.toggle('input-error', !taskInput.value.trim())
})

taskInput.addEventListener('keydown', e=>{
  if(e.key === 'Enter'){
    e.preventDefault()
    addTask(taskInput.value)
    if(taskInput.value.trim()){
      taskInput.value = ''
    }
  }
})

clearCompletedBtn.addEventListener('click', ()=>{
  clearCompletedTasks()
})

filterButtons.forEach(btn=>{
  btn.addEventListener('click', ()=>{
    setFilter(btn.dataset.filter)
  })
})

// Initial render
renderTasks()
