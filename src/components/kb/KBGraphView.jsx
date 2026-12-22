import { useState, useEffect, useRef, useMemo } from 'react';
import { deriveGraph, itemPlainText } from '../../utils/kbDeriveUtils';
import { formatDate } from '../../utils/dateUtils';

/**
 * KBGraphView — Sơ đồ dạng bầu trời sao (mô phỏng lực).
 * Canvas + cột phải. Sao màu theo chủ đề, cỡ và độ sáng theo số đường nối.
 * Thẻ chung là sao-thẻ (hình thoi vàng "#tên"): bài toả quanh thẻ của nó thành chòm.
 * Sao-thẻ luôn hiện tên; tên bài chỉ hiện ở sao đang chọn và sao nối với nó; tên đè lên tên đã vẽ thì bỏ.
 */

const MODE_ITEMS = [
  { key: 'all',  label: 'Tất cả' },
  { key: 'wiki', label: '[[wiki]]' },
  { key: 'tag',  label: 'Thẻ chung' },
];

/* ── Force simulation params (spec §8.6) ───────────────────── */
const REP_K = 2400;
const SPRING_K = 0.012;
const WIKI_WANT = 130;
const TAG_WANT = 90; // bài ↔ sao-thẻ: ngắn để chòm gọn quanh thẻ
const CENTER_X = 0.0022;
const CENTER_Y = 0.0028;
const DAMPING = 0.86;
const ALPHA_DECAY = 0.988;
const ALPHA_MIN = 0.012;
const PAD = 42;

function initPositions(nodes, W, H) {
  const cx = W / 2, cy = H / 2;
  const rx = W * 0.22, ry = H * 0.28;
  nodes.forEach((n, i) => {
    const angle = (2 * Math.PI * i) / nodes.length;
    n.x = cx + rx * Math.cos(angle);
    n.y = cy + ry * Math.sin(angle);
    n.vx = 0;
    n.vy = 0;
  });
}

function stepSimulation(nodes, edges, W, H, alpha) {
  // Repulsion
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      let dx = nodes[j].x - nodes[i].x;
      let dy = nodes[j].y - nodes[i].y;
      let d = Math.sqrt(dx * dx + dy * dy) || 1;
      let f = REP_K / (d * d);
      let fx = (dx / d) * f;
      let fy = (dy / d) * f;
      nodes[i].vx -= fx; nodes[i].vy -= fy;
      nodes[j].vx += fx; nodes[j].vy += fy;
    }
  }

  // Springs (edges)
  const nodeMap = new Map(nodes.map(n => [n.id, n]));
  edges.forEach(e => {
    const a = nodeMap.get(e.from);
    const b = nodeMap.get(e.to);
    if (!a || !b) return;
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    let d = Math.sqrt(dx * dx + dy * dy) || 1;
    const want = e.kind === 'wiki' ? WIKI_WANT : TAG_WANT;
    let f = (d - want) * SPRING_K;
    let fx = (dx / d) * f;
    let fy = (dy / d) * f;
    a.vx += fx; a.vy += fy;
    b.vx -= fx; b.vy -= fy;
  });

  // Center pull
  nodes.forEach(n => {
    n.vx += (W / 2 - n.x) * CENTER_X;
    n.vy += (H / 2 - n.y) * CENTER_Y;
  });

  // Damping + update
  nodes.forEach(n => {
    n.vx *= DAMPING;
    n.vy *= DAMPING;
    n.x += n.vx * alpha * 3.2;
    n.y += n.vy * alpha * 3.2;
    // Clamp to bounds
    n.x = Math.max(PAD, Math.min(W - PAD, n.x));
    n.y = Math.max(PAD, Math.min(H - PAD, n.y));
  });
}

const radiusOf = n => (n.isTag ? 4 + Math.min(n.degree, 24) * 0.15
  : n.degree ? 2.6 + Math.min(n.degree, 6) * 0.75 : 1.8);

export default function KBGraphView({ articles, topics, onOpenReader, inferTagLinks = true }) {
  const [graphMode, setGraphMode] = useState('all');
  const [focusNode, setFocusNode] = useState(null);
  const topicMap = useMemo(() => new Map(topics.map(t => [t.id, t])), [topics]);
  const canvasRef = useRef(null);
  // Vòng vẽ đọc sao đang chọn qua ref: đổi lựa chọn không khởi động lại mô phỏng
  const focusRef = useRef(null);
  useEffect(() => { focusRef.current = focusNode; }, [focusNode]);

  // Derive graph
  const graph = useMemo(() => deriveGraph(articles, { inferTagLinks }), [articles, inferTagLinks]);
  const nodeById = useMemo(() => new Map(graph.nodes.map(n => [n.id, n])), [graph.nodes]);

  // Filter by mode: [[wiki]] không có sao-thẻ
  const visibleNodes = useMemo(() =>
    graphMode === 'wiki' ? graph.nodes.filter(n => !n.isTag) : graph.nodes,
  [graph.nodes, graphMode]);
  const visibleEdges = useMemo(() => {
    if (graphMode === 'all') return graph.edges;
    return graph.edges.filter(e => e.kind === graphMode);
  }, [graph.edges, graphMode]);

  // Sao sáng nhất (bài nhiều đường nối nhất)
  const hubs = useMemo(() =>
    graph.nodes.filter(n => !n.isTag && n.degree > 0).sort((a, b) => b.degree - a.degree).slice(0, 6),
  [graph.nodes]);

  const focused = focusNode ? nodeById.get(focusNode) : null;
  const focusArticle = useMemo(() =>
    focusNode ? articles.find(a => a.id === focusNode) : null,
  [focusNode, articles]);

  // Sao nối với sao đang chọn theo cạnh đang hiện: bài, hoặc sao-thẻ của bài
  const neighbors = useMemo(() => {
    if (!focusNode) return [];
    return visibleEdges
      .filter(e => e.from === focusNode || e.to === focusNode)
      .map(e => {
        const node = nodeById.get(e.from === focusNode ? e.to : e.from);
        return { node, article: node.isTag ? null : articles.find(a => a.id === node.id), via: e.kind };
      })
      .filter(n => n.node.isTag || n.article);
  }, [focusNode, visibleEdges, nodeById, articles]);

  // Simulation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || visibleNodes.length === 0) return;

    const ctx = canvas.getContext('2d');
    const rect = canvas.parentElement.getBoundingClientRect();
    const W = rect.width;
    const H = rect.height;
    canvas.width = W * devicePixelRatio;
    canvas.height = H * devicePixelRatio;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.scale(devicePixelRatio, devicePixelRatio);

    // Màu theo token của trang (đổi theo nền sáng / tối)
    const css = getComputedStyle(canvas);
    const color = name => css.getPropertyValue(name).trim();
    const accent = color('--kb-accent');
    const gold = color('--kb-gold');
    const violet = color('--kb-violet');
    const tx = color('--kb-tx');
    const font = color('--kb-font');

    const simNodes = visibleNodes.map(n => ({ ...n }));
    initPositions(simNodes, W, H);
    const adjacent = new Map(simNodes.map(n => [n.id, new Set()]));
    visibleEdges.forEach(e => { adjacent.get(e.from)?.add(e.to); adjacent.get(e.to)?.add(e.from); });
    ctx.font = `400 12px ${font}`;
    simNodes.forEach(n => {
      n.label = n.title.length > 20 ? n.title.slice(0, 18) + '…' : n.title;
      n.labelW = ctx.measureText(n.label).width;
    });
    let alpha = 1;
    let rafId;

    const draw = () => {
      stepSimulation(simNodes, visibleEdges, W, H, alpha);
      alpha = Math.max(ALPHA_MIN, alpha * ALPHA_DECAY);

      const focus = focusRef.current;
      ctx.clearRect(0, 0, W, H);
      const nodeMap = new Map(simNodes.map(n => [n.id, n]));

      // Đường chòm sao: [[wiki]] liền, thẻ chung đứt
      visibleEdges.forEach(e => {
        const a = nodeMap.get(e.from);
        const b = nodeMap.get(e.to);
        if (!a || !b) return;
        const lit = focus && (e.from === focus || e.to === focus);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = lit ? violet : e.kind === 'wiki' ? accent : gold;
        ctx.globalAlpha = lit ? 0.95 : 0.5;
        ctx.lineWidth = lit ? 2 : 1.2;
        ctx.setLineDash(e.kind === 'tag' ? [4, 5] : []);
        ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // Sao: bài có nối sáng và to hơn, màu theo chủ đề; sao-thẻ là hình thoi vàng
      simNodes.forEach(n => {
        const r = radiusOf(n);
        const fill = topicMap.get(n.topic_id)?.color || tx;

        if (n.id === focus) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, r + 9, 0, Math.PI * 2);
          ctx.strokeStyle = violet;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        if (n.isTag) {
          ctx.save();
          ctx.translate(n.x, n.y);
          ctx.rotate(Math.PI / 4);
          ctx.globalAlpha = 0.3;
          ctx.fillStyle = gold;
          ctx.fillRect(-r, -r, r * 2, r * 2);
          ctx.globalAlpha = 1;
          ctx.strokeStyle = gold;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(-r, -r, r * 2, r * 2);
          ctx.restore();
          return;
        }

        ctx.shadowBlur = n.degree ? 6 + r * 2 : 0;
        ctx.shadowColor = fill;
        ctx.globalAlpha = n.degree ? 1 : 0.6;
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
      });

      // Tên: sao đang chọn, sao-thẻ, rồi sao nối với sao đang chọn; bài khác không hiện tên. Tên đè lên tên đã vẽ thì bỏ
      const near = focus ? adjacent.get(focus) : null;
      const rank = n => (n.id === focus ? 0 : n.isTag ? 1 : near?.has(n.id) ? 2 : 3);
      const placed = [];
      ctx.textAlign = 'center';
      simNodes.filter(n => rank(n) < 3).sort((a, b) => rank(a) - rank(b) || b.degree - a.degree).forEach(n => {
        const r = radiusOf(n);
        const box = { x0: n.x - n.labelW / 2 - 3, x1: n.x + n.labelW / 2 + 3, y0: n.y + r + 3, y1: n.y + r + 19 };
        if (placed.some(p => box.x0 < p.x1 && box.x1 > p.x0 && box.y0 < p.y1 && box.y1 > p.y0)) return;
        placed.push(box);
        ctx.font = `${n.id === focus || n.isTag ? 600 : 400} 12px ${font}`;
        ctx.fillStyle = n.isTag ? gold : tx;
        ctx.fillText(n.label, n.x, n.y + r + 15);
      });

      rafId = requestAnimationFrame(draw);
    };

    draw();

    const handleClick = (e) => {
      const box = canvas.getBoundingClientRect();
      const mx = e.clientX - box.left;
      const my = e.clientY - box.top;
      // Sao gần con trỏ nhất: trong chòm dày, sao đầu mảng chưa chắc là sao được bấm
      let hit = null;
      let best = Infinity;
      simNodes.forEach(n => {
        const d = Math.hypot(mx - n.x, my - n.y);
        if (d <= radiusOf(n) + 8 && d < best) { hit = n; best = d; }
      });
      setFocusNode(prev => (hit && prev !== hit.id ? hit.id : null));
    };
    canvas.addEventListener('click', handleClick);

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('click', handleClick);
    };
  }, [visibleNodes, visibleEdges, topicMap]);

  return (
    <div className="kb-graph-view" style={{ animation: 'kb-in .22s ease' }}>
      <div className="kb-graph__canvas-wrap">
        <canvas ref={canvasRef} className="kb-graph__canvas" />

        <div className="kb-graph__overlay-tl">
          <div className="kb-graph__stats"><b>{articles.length} sao</b> · {visibleEdges.length} đường nối</div>
          <div className="kb-graph__legend">
            <div className="kb-graph__legend-row"><span className="kb-graph__swatch kb-graph__swatch--wiki" />Liên kết [[wiki]]</div>
            <div className="kb-graph__legend-row"><span className="kb-graph__swatch kb-graph__swatch--tag" />Thẻ chung</div>
            <div className="kb-graph__legend-row"><span className="kb-graph__swatch kb-graph__swatch--lone" />Chưa nối</div>
          </div>
        </div>

        <div className="kb-graph__overlay-tr">
          <div className="kb-seg" role="group" aria-label="Kiểu nối">
            {MODE_ITEMS.map(m => (
              <button
                key={m.key}
                className={`kb-seg__item${graphMode === m.key ? ' is-active' : ''}`}
                onClick={() => {
                  setGraphMode(m.key);
                  if (m.key === 'wiki' && focused?.isTag) setFocusNode(null); // sao-thẻ bị ẩn
                }}
                aria-pressed={graphMode === m.key}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <aside className="kb-graph__aside">
        {focused ? (
          <div className="kb-graph__focus" style={{ animation: 'kb-in .22s ease' }}>
            <div className="kb-graph__aside-top">
              <span className="kb-graph__picked">Đang chọn</span>
              <button className="kb-icon-btn" onClick={() => setFocusNode(null)} title="Bỏ chọn" aria-label="Bỏ chọn">✕</button>
            </div>
            {focusArticle && (
              <div className="kb-graph__aside-type">
                <span style={{ color: topicMap.get(focusArticle.topic_id)?.color }}>{topicMap.get(focusArticle.topic_id)?.name || 'Chưa xếp'}</span>
                {` · ${formatDate(focusArticle.created_at)}`}
              </div>
            )}
            <h2 className="kb-graph__aside-title">{focused.title}</h2>
            {focusArticle && (
              <>
                <p className="kb-graph__aside-excerpt">{itemPlainText(focusArticle).slice(0, 200)}</p>
                <button className="kb-btn-violet" onClick={() => onOpenReader(focusArticle)}>Mở bài ↗</button>
              </>
            )}

            {neighbors.length > 0 && (
              <div className="kb-graph__neighbors">
                <h3 className="kb-graph__neighbors-title">{focused.isTag ? 'Bài' : 'Nối với'} · {neighbors.length}</h3>
                {neighbors.map(({ node, article, via }) => (
                  <button key={node.id} className="kb-graph__neighbor-row" onClick={() => setFocusNode(node.id)}>
                    <span className="kb-dot" style={{ '--kb-topic': node.isTag ? 'var(--kb-gold)' : article._topic?.color }} />
                    <span className="kb-graph__neighbor-title">{node.title}</span>
                    <span className="kb-graph__neighbor-via">{node.isTag ? `${node.degree} bài` : via === 'wiki' ? '[[wiki]]' : ''}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div>
            <h2 className="kb-graph__aside-title">Bầu trời tri thức</h2>
            <p className="kb-graph__aside-excerpt">
              Mỗi ngôi sao là một bài, càng nhiều nối càng sáng. Đường liền là liên kết [[wiki]]; bài chung thẻ toả quanh sao-thẻ vàng #tên-thẻ.
            </p>
          </div>
        )}

        {hubs.length > 0 && (
          <div className="kb-graph__neighbors">
            <h3 className="kb-graph__neighbors-title">Sao sáng nhất</h3>
            {hubs.map(h => (
              <button key={h.id} className="kb-graph__neighbor-row" onClick={() => setFocusNode(h.id)}>
                <span className="kb-graph__neighbor-title">{h.title}</span>
                <span className="kb-graph__neighbor-via">{h.degree} nối</span>
              </button>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}
