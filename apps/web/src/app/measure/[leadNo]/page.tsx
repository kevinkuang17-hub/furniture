'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

export default function StaffMeasureWorkPage() {
  const params = useParams();
  const leadNo = String(params?.leadNo || '');
  const [lead, setLead] = useState<any>(null);
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTpl, setSelectedTpl] = useState<any>(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [widthMm, setWidthMm] = useState('3400');
  const [heightMm, setHeightMm] = useState('2750');
  const [depthMm, setDepthMm] = useState('600');
  const [beamNote, setBeamNote] = useState('');
  const [socketNote, setSocketNote] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [generatedPreview, setGeneratedPreview] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!leadNo) return;
    fetch(`/api/measure-task/${encodeURIComponent(leadNo)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!d.ok) {
          setError(d.message || '未找到量尺工单');
          return;
        }
        setLead(d.lead);
        setTemplates(d.templates || []);
        const rec = d.lead.measureRecord;
        const initTpl = (d.templates || []).find((t: any) => t.code === rec?.templateType) || d.templates?.[0];
        if (initTpl) {
          setSelectedTpl(initTpl);
          setWidthMm(rec?.widthMm || initTpl.defaultW || '3400');
          setHeightMm(rec?.heightMm || initTpl.defaultH || '2750');
          setDepthMm(rec?.depthMm || initTpl.defaultD || '600');
        }
        if (rec) {
          setBeamNote(rec.beamObstacleNote || '');
          setSocketNote(rec.socketNote || '');
          setPhotos(rec.photos || []);
          if (rec.generatedBlueprint) setGeneratedPreview(rec.generatedBlueprint);
        }
      })
      .catch(() => setError('网络异常，无法加载工单'));
  }, [leadNo]);

  async function handleAccept() {
    const res = await fetch(`/api/measure-task/${encodeURIComponent(leadNo)}/accept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ staffName: lead?.assignedDesigner })
    });
    const d = await res.json();
    if (d.ok) {
      setLead(d.lead);
      setToast(d.message || '接单成功');
    }
  }

  function handleFilePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        const maxW = 900;
        const scale = Math.min(1, maxW / img.width);
        c.width = img.width * scale;
        c.height = img.height * scale;
        const ctx = c.getContext('2d');
        ctx?.drawImage(img, 0, 0, c.width, c.height);
        const compressed = c.toDataURL('image/jpeg', 0.78);
        setPhotos((prev) => [compressed, ...prev].slice(0, 6));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  // 在预设房子/家具底图上自动绘制工程尺寸标注线与水印，生成标准量尺留底图
  async function generateAnnotatedBlueprint(): Promise<string> {
    return new Promise((resolve) => {
      const canvas = canvasRef.current || document.createElement('canvas');
      canvas.width = 1000;
      canvas.height = 640;
      const ctx = canvas.getContext('2d')!;

      const drawOverlay = () => {
        // 深色半透明边框遮罩突出工程标注
        ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.fillRect(0, 0, 1000, 640);

        // 顶部工程标题栏
        ctx.fillStyle = 'rgba(17, 17, 17, 0.88)';
        ctx.fillRect(0, 0, 1000, 64);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
        ctx.fillText(`AIKSTAR 现场量尺确认图纸 · ${selectedTpl?.name || '空间底图'}`, 24, 40);
        ctx.fillStyle = '#E6C596';
        ctx.font = '16px monospace';
        ctx.fillText(`单号: ${leadNo}`, 760, 40);

        // 中央测量范围虚线框
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 6]);
        ctx.strokeRect(130, 115, 740, 390);
        ctx.setLineDash([]);

        // 顶部宽幅标注线 W
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(130, 96);
        ctx.lineTo(870, 96);
        ctx.stroke();
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(390, 76, 220, 34);
        ctx.fillStyle = '#FDE047';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(`总宽 W = ${widthMm} mm`, 412, 100);

        // 左侧净高标注线 H
        ctx.beginPath();
        ctx.moveTo(106, 115);
        ctx.lineTo(106, 505);
        ctx.stroke();
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(16, 286, 104, 54);
        ctx.fillStyle = '#FDE047';
        ctx.font = 'bold 17px sans-serif';
        ctx.fillText('净高 H', 38, 308);
        ctx.fillText(`${heightMm}mm`, 30, 330);

        // 底部深度与备注信息条
        ctx.fillStyle = 'rgba(17, 17, 17, 0.9)';
        ctx.fillRect(0, 535, 1000, 105);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 18px "Microsoft YaHei", sans-serif';
        ctx.fillText(`预留深度 D = ${depthMm} mm   |   客户：${lead?.customerName || ''}（${lead?.city || ''} ${lead?.areaSqm || ''}）`, 24, 570);
        ctx.fillStyle = '#E2E8F0';
        ctx.font = '15px "Microsoft YaHei", sans-serif';
        ctx.fillText(`梁柱/避让备注：${beamNote || '无'}   |   电源/插座：${socketNote || '常规预留'}   |   师傅：${lead?.assignedDesigner || ''}`, 24, 608);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setGeneratedPreview(dataUrl);
        resolve(dataUrl);
      };

      const bg = new Image();
      bg.crossOrigin = 'anonymous';
      bg.onload = () => {
        ctx.drawImage(bg, 0, 0, 1000, 640);
        drawOverlay();
      };
      bg.onerror = () => {
        // 跨域或离线兜底深蓝 CAD 网格底图
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(0, 0, 1000, 640);
        drawOverlay();
      };
      bg.src = selectedTpl?.imageUrl || '';
    });
  }

  async function handleGenerateAndSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const blueprintUrl = await generateAnnotatedBlueprint();
      const res = await fetch(`/api/measure-task/${encodeURIComponent(leadNo)}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateType: selectedTpl?.code || 'wardrobe_wall',
          templateName: selectedTpl?.name || '预设量尺底图',
          widthMm,
          heightMm,
          depthMm,
          beamObstacleNote: beamNote,
          socketNote,
          generatedBlueprint: blueprintUrl,
          photos
        })
      });
      const d = await res.json();
      setToast(d.message || '提交成功');
      if (d.ok) setLead(d.lead);
    } finally {
      setSubmitting(false);
    }
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl p-8 max-w-md w-full text-center space-y-4 border">
          <div className="text-lg font-bold text-red-600">{error}</div>
          <Link href="/" className="inline-block px-6 py-2.5 rounded-full bg-[#111111] text-white text-sm">返回官网</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F5F2] text-[#0f172a] pb-12">
      <header className="bg-[#181818] text-white px-4 sm:px-6 py-4 flex items-center justify-between">
        <div>
          <div className="text-base font-bold tracking-wider">AIKSTAR 师傅现场量尺工作台</div>
          <div className="text-xs text-white/75 mt-0.5">微信 / 浏览器直接打开 · 选底图填尺寸自动出图留底</div>
        </div>
        <span className="px-3 py-1 rounded-full bg-[#9E784B] text-xs font-mono font-bold">{leadNo}</span>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {toast && <div className="p-4 rounded-xl bg-green-700 text-white text-sm font-semibold shadow-md">{toast}</div>}

        {/* 1. 客户与派单工单卡片 */}
        {lead && (
          <div className="bg-white rounded-2xl p-5 border border-[#E5E0D6] shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-lg font-bold">客户：{lead.customerName}（{lead.city || '待确认'} · {lead.areaSqm || '-'}）</div>
                <div className="text-sm text-[#475569] mt-0.5">风格偏好：{lead.stylePreference} · 指派师傅：<b>{lead.assignedDesigner}</b></div>
              </div>
              <div className="flex flex-wrap gap-2">
                <a href={`tel:${lead.phone}`} className="px-4 py-2 rounded-full border border-[#111111] text-sm font-semibold">
                  📞 拨打 {lead.phone}
                </a>
                {lead.dispatchStatus !== 'accepted' && lead.dispatchStatus !== 'onsite_done' ? (
                  <button onClick={handleAccept} className="px-5 py-2 rounded-full bg-[#9E784B] text-white text-sm font-semibold cursor-pointer">
                    ✓ 立即确认接单
                  </button>
                ) : (
                  <span className="px-4 py-2 rounded-full bg-green-100 text-green-800 text-sm font-semibold">
                    {lead.dispatchStatus === 'onsite_done' ? '✓ 已完成量尺提交' : '✓ 已接单待上门'}
                  </span>
                )}
              </div>
            </div>
            {lead.remark && <div className="p-3 rounded-xl bg-[#FAF9F6] text-sm text-[#334155]">需求备注：{lead.remark}</div>}
          </div>
        )}

        {/* 2. 选择后台预设房子图像 / 家具图像底图 */}
        <div className="bg-white rounded-2xl p-5 border border-[#E5E0D6] shadow-sm space-y-4">
          <div>
            <h2 className="text-base font-bold">第一步：选择后台预设房子空间 / 家具标准底图</h2>
            <p className="text-xs text-[#475569] mt-0.5">点选后填写下方对应毫米尺寸，系统将自动在底图上生成工程标注图纸</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {templates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  setSelectedTpl(tpl);
                  setWidthMm(tpl.defaultW);
                  setHeightMm(tpl.defaultH);
                  setDepthMm(tpl.defaultD);
                }}
                className={`rounded-xl overflow-hidden border-2 text-left transition cursor-pointer ${
                  selectedTpl?.id === tpl.id ? 'border-[#9E784B] ring-2 ring-[#9E784B]/30' : 'border-[#E5E0D6]'
                }`}
              >
                <img src={tpl.imageUrl} alt={tpl.name} className="w-full h-28 object-cover" />
                <div className="p-2.5 bg-white">
                  <div className="text-xs text-[#9E784B] font-semibold">{tpl.category}</div>
                  <div className="text-sm font-bold truncate">{tpl.name}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 3. 填写对应毫米尺寸 + 实时预览标注图纸 + 现场拍照 */}
        <form onSubmit={handleGenerateAndSubmit} className="bg-white rounded-2xl p-5 border border-[#E5E0D6] shadow-sm space-y-5">
          <div>
            <h2 className="text-base font-bold">第二步：填写现场实测尺寸（单位：mm）并自动生成标注图纸</h2>
            {selectedTpl?.tip && <p className="text-xs text-[#9E784B] mt-0.5">量尺提醒：{selectedTpl.tip}</p>}
          </div>

          {/* 实时可视叠加标注底图预览 */}
          {selectedTpl && (
            <div className="relative rounded-2xl overflow-hidden border-2 border-[#111111] bg-[#0F172A]">
              <img src={selectedTpl.imageUrl} alt={selectedTpl.name} className="w-full h-64 sm:h-80 object-cover opacity-75" />
              <div className="absolute inset-0 flex flex-col justify-between p-4 bg-black/25">
                <div className="flex justify-between items-center">
                  <span className="px-3 py-1 rounded-lg bg-[#111111]/85 text-white text-xs font-bold">{selectedTpl.name}</span>
                  <span className="px-3 py-1 rounded-lg bg-[#FACC15] text-[#111111] text-xs font-bold">总宽 W = {widthMm} mm</span>
                </div>
                <div className="border-2 border-dashed border-[#FACC15] rounded-xl h-32 sm:h-44 flex items-center justify-between px-3">
                  <span className="px-2.5 py-1 rounded bg-[#111111]/85 text-[#FDE047] text-xs font-bold">净高 H = {heightMm} mm</span>
                  <span className="px-2.5 py-1 rounded bg-[#111111]/85 text-white text-xs font-bold">预留深度 D = {depthMm} mm</span>
                </div>
                <div className="px-3 py-1.5 rounded-lg bg-[#111111]/85 text-white text-xs truncate">
                  避让/电源备注：{beamNote || '无'} · {socketNote || '常规电源'}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">实测总宽 W (mm) *</label>
              <input required value={widthMm} onChange={(e) => setWidthMm(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] font-mono font-bold" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">实测净高 H (mm) *</label>
              <input required value={heightMm} onChange={(e) => setHeightMm(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] font-mono font-bold" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">预留深度 D (mm) *</label>
              <input required value={depthMm} onChange={(e) => setDepthMm(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] font-mono font-bold" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input value={beamNote} onChange={(e) => setBeamNote(e.target.value)} placeholder="梁柱 / 空调出风口 / 踢脚线避让说明" className="px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
            <input value={socketNote} onChange={(e) => setSocketNote(e.target.value)} placeholder="220V 灯带电源 / 开关插座位置" className="px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
          </div>

          {/* 手机直接拍照上传留底 */}
          <div className="space-y-2.5">
            <label className="block text-sm font-bold">第三步：现场拍照留底（支持手机直接调用相机拍照）</label>
            <input type="file" accept="image/*" capture="environment" onChange={handleFilePhoto} className="block w-full text-sm file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-[#111111] file:text-white file:font-semibold" />
            {photos.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {photos.map((ph, idx) => (
                  <img key={idx} src={ph} alt="现场实拍" className="w-24 h-20 rounded-xl object-cover border" />
                ))}
              </div>
            )}
          </div>

          <canvas ref={canvasRef} className="hidden" />

          <div className="flex flex-wrap gap-3 pt-2">
            <button type="button" onClick={generateAnnotatedBlueprint} className="px-5 py-3 rounded-full border border-[#9E784B] text-[#9E784B] font-semibold cursor-pointer">
              预览生成的标注图纸
            </button>
            <button type="submit" disabled={submitting} className="flex-1 py-3 rounded-full bg-[#111111] text-white font-bold cursor-pointer">
              {submitting ? '正在生成图纸并提交...' : '✦ 自动生成标注图纸并提交留底'}
            </button>
          </div>

          {generatedPreview && (
            <div className="pt-4 border-t space-y-2">
              <div className="text-sm font-bold text-green-700">✓ 已自动生成标准工程标注图纸（已同步至公司后台）：</div>
              <img src={generatedPreview} alt="生成的量尺图纸" className="w-full rounded-xl border shadow-md" />
            </div>
          )}
        </form>
      </main>
    </div>
  );
}
