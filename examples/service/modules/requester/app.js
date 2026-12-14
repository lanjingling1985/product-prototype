const { root, data, page, esc } = api
const ticket = data.ticket
const draft = ticket.status === '草稿'
const title = draft ? data.reqDraft || '' : ticket.title
const heading = '<div class="req-head"><span>服务台 / 我的申请</span><span>' + esc(ticket.id) + '</span></div>'

if (page.id === 'request-new') {
  root.innerHTML = `<section class="req-sheet">
    ${heading}
    <h2>新建工单</h2>
    <form id="req-form">
      <div data-key="req-field" class="req-field">
        <label for="req-title">工单标题</label>
        <input type="text" id="req-title" data-note="req-field" placeholder="例如，三楼会议室投影仪无信号"
          aria-describedby="req-error req-count" aria-required="true" ${draft ? '' : 'readonly'}>
        <div class="req-help">
          <span id="req-error" role="alert"></span>
          <span id="req-count"></span>
        </div>
      </div>
      <div class="req-foot" data-control>
        <span>${draft ? '提交后由服务台处理' : '当前工单' + esc(ticket.status) + '，不可重复提交'}</span>
        <button type="submit" id="req-submit" class="req-primary" ${draft ? '' : 'disabled'}>${draft ? '提交工单' : '已提交'}</button>
      </div>
    </form>
  </section>`
  const input = root.querySelector('#req-title')
  const error = root.querySelector('#req-error')
  const size = () => Array.from(input.value.trim()).length
  const count = () => { root.querySelector('#req-count').textContent = size() + ' / 40' }
  input.value = title
  count()
  input.oninput = () => {
    data.reqDraft = input.value
    error.textContent = ''
    input.removeAttribute('aria-invalid')
    count()
  }
  root.querySelector('#req-form').onsubmit = event => {
    event.preventDefault()
    if (ticket.status !== '草稿') return
    const length = size()
    if (!length || length > 40) {
      error.textContent = api.feedback('ReqA1', length ? '标题过长' : 'invalid')
      input.setAttribute('aria-invalid', 'true')
      input.focus()
      return
    }
    ticket.title = input.value.trim()
    ticket.status = '待处理'
    delete data.reqDraft
    api.feedback('ReqA1')
  }
} else if (page.id === 'request-detail') {
  const states = ['草稿', '待处理', '已办结']
  const current = states.indexOf(ticket.status)
  root.innerHTML = `<section class="req-sheet">
    <div data-key="req-record">
      ${heading}
      <h2 id="req-subject">${esc(title.trim() || '未命名工单')}</h2>
      <p>${['尚未提交，服务台暂不可见。', '已提交，等待服务台处理。', '服务台已完成处理。'][current]}</p>
    </div>
    <div class="req-progress" data-key="req-progress">
      <strong>办理进度</strong>
      <ol>${states.map((s, i) => `<li ${current === i ? 'id="req-status" aria-current="step"' : ''} class="${i <= current ? 'req-done' : ''}">${s}</li>`).join('')}</ol>
    </div>
  </section>`
}
