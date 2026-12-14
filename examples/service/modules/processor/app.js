const {root, data, page, scene, go, esc, feedback} = api
const ticket = data.ticket
if (scene === '待处理' || scene === '已办结') {
  ticket.status = scene
  ticket.title = '会议室灯具报修'
}
const pending = ticket.status === '待处理'
const done = ticket.status === '已办结'
const queue = page.id === 'agent-queue'
const subject = pending || done
  ? `<div class="agent-info"><span class="agent-code">${esc(ticket.id)}</span>
       <strong id="agent-subject">${esc(ticket.title)}</strong></div>`
  : ''
const badge = `<span class="agent-badge" id="agent-status">${esc(ticket.status)}</span>`

if (queue) {
  root.innerHTML = `
    <section class="agent-work">
      <div class="agent-heading" data-key="agent-count">
        <h2>待办工单</h2><span id="agent-count">${pending ? 1 : 0}</span>
      </div>
      ${pending ? `
        <div class="agent-row">
          ${subject}${badge}
          <span data-control><button class="agent-primary" id="agent-open">查看工单</button></span>
        </div>` : `
        <div class="agent-empty"><strong>暂无待处理工单</strong>
          <p>${done ? esc(ticket.id) + ' 已办结' : '新工单提交后会显示在这里'}</p>
        </div>`}
    </section>`
  if (pending) root.querySelector('#agent-open').onclick = () => go('agent-detail')
} else {
  root.innerHTML = `
    <section class="agent-work">
      <div class="agent-heading"><h2>工单处理</h2></div>
      <div class="agent-row" data-key="agent-record">
        ${subject ? subject + badge : '<strong id="agent-empty">暂无可查看的工单</strong>'}
      </div>
      <div class="agent-actions">
        <span data-control><button class="agent-secondary" id="agent-back">返回待办</button></span>
        ${pending ? '<span data-control><button class="agent-primary" id="agent-finish">确认办结</button></span>' : ''}
      </div>
    </section>`
  root.querySelector('#agent-back').onclick = () => go('agent-queue')
  if (pending) root.querySelector('#agent-finish').onclick = () => {
    if (ticket.status !== '待处理') return
    ticket.status = '已办结'
    feedback('AgentA2')
  }
}
