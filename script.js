document.addEventListener("DOMContentLoaded", () => {
    const lanudPerKodau = {
        "KODAU I": [
            "Lanud Halim Perdanakusuma",
            "Lanud Atang Sendjaja",
            "Lanud Roesmin Nurjadin",
            "Lanud Supadio",
            "Lanud R. Suryadi Suryadarma",
            "Lanud Sulaiman",
            "Lanud Husein Sastranegara",
            "Lanud Soewondo",
            "Lanud Raden Sadjad",
            "Lanud Sultan Iskandar Muda",
            "Lanud Sri Mulyono Herlambang",
            "Lanud Sultan Sjahrir",
            "Lanud Raja Haji Fisabilillah",
            "Lanud Wiriadinata",
            "Lanud Maimun Saleh",
            "Lanud H. Abdullah Sanusi Hanandjoeddin",
            "Lanud Pangeran M. Bun Yamin",
            "Lanud Harry Hadisoemantri",
            "Lanud Sukani",
            "Lanud Hang Nadim",
            "Lanud Iskandar",
            "Lanud Gorda",
            "Lanud Rumpin"
        ],
        "KODAU II": [
            "Lanud Iswahjudi",
            "Lanud Abdulrachman Saleh",
            "Lanud Sultan Hasanuddin",
            "Lanud Sam Ratulangi",
            "Lanud El Tari",
            "Lanud Adisutjipto",
            "Lanud Adi Soemarmo",
            "Lanud Anang Busra",
            "Lanud Muljono",
            "Lanud Dhomber",
            "Lanud I Gusti Ngurah Rai",
            "Lanud Tuan Guru KH. Muhammad Zainudin Abdul Madjid",
            "Lanud Sjamsuddin Noor",
            "Lanud Haluoleo",
            "Lanud Jenderal Besar Soedirman"
        ],
        "KODAU III": [
            "Lanud Manuhua",
            "Lanud Silas Papare",
            "Lanud Leo Wattimena",
            "Lanud Pattimura",
            "Lanud Johannes Abraham Dimara",
            "Lanud Yohanis Kapiyau",
            "Lanud Dumatubun",
            "Lanud IG Dewanto",
            "Lanud Corinus Krey Wamena"
        ]
    };

    const firebaseConfig = {
        apiKey: "",
        authDomain: "",
        databaseURL: "",
        projectId: "",
        storageBucket: "",
        messagingSenderId: "",
        appId: ""
    };

    const STORAGE_KEY = "input_output_pangan_tniau_shared_v3";
    const DB_PATH = "ketahanan_pangan_tniau/records";

    let records = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    let editingId = null;
    let dbRef = null;
    let isCloudActive = false;

    const statusSinkron = document.getElementById("status-sinkron");
    const kodauSelect = document.getElementById("kodau");
    const lanudSelect = document.getElementById("lanud");
    const tanggalInput = document.getElementById("tanggal");
    const sektorInput = document.getElementById("sektor");
    const komoditasInput = document.getElementById("komoditas");
    const masaTanamInput = document.getElementById("masa-tanam");
    const masaPanenInput = document.getElementById("masa-panen");
    const luasInput = document.getElementById("luas");
    const hasilInput = document.getElementById("hasil");
    const pelaporInput = document.getElementById("pelapor");

    const form = document.getElementById("form-pangan");
    const judulForm = document.getElementById("judul-form");
    const btnSimpanForm = document.getElementById("btn-simpan-form");
    const btnBatalEdit = document.getElementById("btn-batal-edit");
    const btnDownloadExcel = document.getElementById("btn-download-excel");

    const tbody = document.getElementById("output-tbody");
    const filterKodau = document.getElementById("filter-kodau");
    const filterCari = document.getElementById("filter-cari");

    function setDefaultDates() {
        const today = new Date().toISOString().slice(0, 10);
        tanggalInput.value = today;
        masaTanamInput.value = today;
        masaPanenInput.value = today;
    }

    setDefaultDates();

    function parseAngka(val) {
        if (typeof val === "number") return Number.isFinite(val) ? val : 0;
        const bersih = String(val || "").trim().replace(/\s+/g, "").replace(",", ".");
        const angka = parseFloat(bersih);
        return Number.isFinite(angka) ? angka : 0;
    }

    function escapeHtml(teks) {
        return String(teks ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function normalizeRecords(rawList) {
        if (!Array.isArray(rawList)) return [];
        const today = new Date().toISOString().slice(0, 10);
        return rawList.map((item, i) => ({
            id: Number(item.id) || Date.now() + i,
            kodau: item.kodau || "KODAU I",
            lanud: item.lanud || "",
            tanggal: item.tanggal || today,
            sektor: item.sektor || "Pertanian",
            komoditas: item.komoditas || "",
            masaTanam: item.masaTanam || "",
            masaPanen: item.masaPanen || "",
            luas: parseAngka(item.luas),
            hasil: parseAngka(item.hasil),
            pelapor: item.pelapor || ""
        }));
    }

    function isiDropdownLanud(kodauVal, lanudTerpilih = "") {
        lanudSelect.innerHTML = "";
        if (!kodauVal) {
            lanudSelect.disabled = true;
            lanudSelect.innerHTML = '<option value="">-- Pilih KODAU Terlebih Dahulu --</option>';
            return;
        }
        lanudSelect.disabled = false;
        lanudSelect.innerHTML = '<option value="">-- Pilih Lanud --</option>';
        const daftar = lanudPerKodau[kodauVal] || [];
        daftar.forEach((nama) => {
            const opt = document.createElement("option");
            opt.value = nama;
            opt.textContent = nama;
            if (nama === lanudTerpilih) opt.selected = true;
            lanudSelect.appendChild(opt);
        });
        if (lanudTerpilih && !daftar.includes(lanudTerpilih)) {
            const optCustom = document.createElement("option");
            optCustom.value = lanudTerpilih;
            optCustom.textContent = lanudTerpilih;
            optCustom.selected = true;
            lanudSelect.appendChild(optCustom);
        }
    }

    kodauSelect.addEventListener("change", () => {
        isiDropdownLanud(kodauSelect.value);
    });

    function resetModeForm() {
        editingId = null;
        judulForm.textContent = "Input Laporan";
        btnSimpanForm.textContent = "Simpan Laporan";
        btnBatalEdit.hidden = true;
        form.reset();
        setDefaultDates();
        isiDropdownLanud("");
    }

    btnBatalEdit.addEventListener("click", resetModeForm);

    function syncRecords() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
        if (isCloudActive && dbRef) {
            dbRef.set(records).catch((err) => {
                console.error("Gagal sinkronisasi cloud:", err);
            });
        }
    }

    function updateRingkasan(filtered) {
        const totalLuas = filtered.reduce((sum, r) => sum + parseAngka(r.luas), 0);
        const totalHasil = filtered.reduce((sum, r) => sum + parseAngka(r.hasil), 0);

        document.getElementById("kpi-jumlah").textContent = `${filtered.length} Data`;
        document.getElementById("total-luas").textContent = `${totalLuas.toLocaleString("id-ID", { maximumFractionDigits: 2 })} M`;
        document.getElementById("total-hasil").textContent = `${totalHasil.toLocaleString("id-ID", { maximumFractionDigits: 2 })} Ton`;
    }

    function getFilteredRecords() {
        const fKodau = filterKodau.value;
        const fCari = filterCari.value.toLowerCase().trim();

        return records.filter((item) => {
            const okKodau = fKodau === "ALL" || item.kodau === fKodau;
            const okCari =
                !fCari ||
                String(item.lanud || "").toLowerCase().includes(fCari) ||
                String(item.komoditas || "").toLowerCase().includes(fCari) ||
                String(item.sektor || "").toLowerCase().includes(fCari) ||
                String(item.masaTanam || "").toLowerCase().includes(fCari) ||
                String(item.masaPanen || "").toLowerCase().includes(fCari) ||
                String(item.pelapor || "").toLowerCase().includes(fCari);
            return okKodau && okCari;
        });
    }

    function downloadExcel() {
        const filtered = getFilteredRecords();
        if (filtered.length === 0) {
            alert("Tidak ada data laporan untuk diunduh.");
            return;
        }

        const totalLuas = filtered.reduce((sum, r) => sum + parseAngka(r.luas), 0);
        const totalHasil = filtered.reduce((sum, r) => sum + parseAngka(r.hasil), 0);
        const tanggalCetak = new Date().toISOString().slice(0, 10);
        const namaFile = `Ketahanan_Pangan_TNI_AU_${tanggalCetak}`;

        const rows = filtered.map((item, idx) => ({
            "No": idx + 1,
            "Tanggal": item.tanggal || "",
            "KODAU": item.kodau || "",
            "Lanud": item.lanud || "",
            "Sektor": item.sektor || "",
            "Komoditas": item.komoditas || "",
            "Masa Tanam": item.masaTanam || "",
            "Masa Panen": item.masaPanen || "",
            "Luas (M)": Number(parseAngka(item.luas).toFixed(2)),
            "Hasil (Ton)": Number(parseAngka(item.hasil).toFixed(2)),
            "Pelapor": item.pelapor || ""
        }));

        rows.push({
            "No": "",
            "Tanggal": "",
            "KODAU": "",
            "Lanud": "",
            "Sektor": "",
            "Komoditas": "",
            "Masa Tanam": "",
            "Masa Panen": "TOTAL",
            "Luas (M)": Number(totalLuas.toFixed(2)),
            "Hasil (Ton)": Number(totalHasil.toFixed(2)),
            "Pelapor": ""
        });

        if (typeof XLSX !== "undefined") {
            const ws = XLSX.utils.json_to_sheet(rows);
            ws["!cols"] = [
                { wch: 6 },
                { wch: 13 },
                { wch: 12 },
                { wch: 34 },
                { wch: 14 },
                { wch: 20 },
                { wch: 14 },
                { wch: 14 },
                { wch: 14 },
                { wch: 15 },
                { wch: 26 }
            ];
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Laporan Ketahanan Pangan");
            XLSX.writeFile(wb, `${namaFile}.xlsx`);
            return;
        }

        const headers = Object.keys(rows[0]);
        const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
        const csvLines = [
            headers.map(escapeCsv).join(","),
            ...rows.map((r) => headers.map((h) => escapeCsv(r[h])).join(","))
        ];
        const blob = new Blob(["\uFEFF" + csvLines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${namaFile}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    btnDownloadExcel.addEventListener("click", downloadExcel);

    function renderOutput() {
        const filtered = getFilteredRecords();
        updateRingkasan(filtered);

        tbody.innerHTML = "";
        if (filtered.length === 0) {
            tbody.innerHTML = '<tr><td colspan="12" style="text-align:center; padding:16px;">Belum ada data laporan. Siapa saja dapat menambah lewat form input.</td></tr>';
            return;
        }

        filtered.forEach((item, idx) => {
            const tr = document.createElement("tr");
            tr.dataset.id = item.id;
            if (item.id === editingId) tr.classList.add("row-editing");

            const luasAngka = parseAngka(item.luas);
            const hasilAngka = parseAngka(item.hasil);

            tr.innerHTML = `
                <td>${idx + 1}</td>
                <td class="cell-edit" contenteditable="true" data-field="tanggal">${escapeHtml(item.tanggal)}</td>
                <td>
                    <select class="cell-select" data-field="kodau" aria-label="KODAU baris ${idx + 1}">
                        <option value="KODAU I" ${item.kodau === "KODAU I" ? "selected" : ""}>KODAU I</option>
                        <option value="KODAU II" ${item.kodau === "KODAU II" ? "selected" : ""}>KODAU II</option>
                        <option value="KODAU III" ${item.kodau === "KODAU III" ? "selected" : ""}>KODAU III</option>
                    </select>
                </td>
                <td class="cell-edit" contenteditable="true" data-field="lanud">${escapeHtml(item.lanud)}</td>
                <td>
                    <select class="cell-select" data-field="sektor" aria-label="Sektor baris ${idx + 1}">
                        <option value="Pertanian" ${item.sektor === "Pertanian" ? "selected" : ""}>Pertanian</option>
                        <option value="Perikanan" ${item.sektor === "Perikanan" ? "selected" : ""}>Perikanan</option>
                        <option value="Peternakan" ${item.sektor === "Peternakan" ? "selected" : ""}>Peternakan</option>
                        <option value="Perkebunan" ${item.sektor === "Perkebunan" ? "selected" : ""}>Perkebunan</option>
                    </select>
                </td>
                <td class="cell-edit" contenteditable="true" data-field="komoditas">${escapeHtml(item.komoditas)}</td>
                <td class="cell-edit" contenteditable="true" data-field="masaTanam">${escapeHtml(item.masaTanam)}</td>
                <td class="cell-edit" contenteditable="true" data-field="masaPanen">${escapeHtml(item.masaPanen)}</td>
                <td class="cell-edit cell-num" contenteditable="true" data-field="luas">${luasAngka.toLocaleString("id-ID", { maximumFractionDigits: 2 })}</td>
                <td class="cell-edit cell-num" contenteditable="true" data-field="hasil">${hasilAngka.toLocaleString("id-ID", { maximumFractionDigits: 2 })}</td>
                <td class="cell-edit" contenteditable="true" data-field="pelapor">${escapeHtml(item.pelapor)}</td>
                <td class="aksi-cell">
                    <button type="button" class="btn-edit" data-id="${item.id}">Edit</button>
                    <button type="button" class="btn-hapus" data-id="${item.id}">Hapus</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    function commitCellEdit(el) {
        const tr = el.closest("tr");
        if (!tr || !tr.dataset.id) return;
        const id = Number(tr.dataset.id);
        const field = el.dataset.field;
        if (!field) return;

        const target = records.find((r) => r.id === id);
        if (!target) return;

        if (el.tagName === "SELECT") {
            target[field] = el.value;
            syncRecords();
            updateRingkasan(getFilteredRecords());
            return;
        }

        const rawText = el.textContent.trim();
        if (field === "luas" || field === "hasil") {
            const nilai = parseAngka(rawText);
            target[field] = nilai;
            el.textContent = nilai.toLocaleString("id-ID", { maximumFractionDigits: 2 });
        } else {
            target[field] = rawText;
        }

        syncRecords();
        updateRingkasan(getFilteredRecords());
    }

    tbody.addEventListener("focusout", (e) => {
        if (e.target.matches(".cell-edit, .cell-select")) {
            commitCellEdit(e.target);
        }
    });

    tbody.addEventListener("change", (e) => {
        if (e.target.matches(".cell-select")) {
            commitCellEdit(e.target);
        }
    });

    tbody.addEventListener("keydown", (e) => {
        if (e.target.matches(".cell-edit") && e.key === "Enter") {
            e.preventDefault();
            e.target.blur();
        }
    });

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const payload = {
            kodau: kodauSelect.value,
            lanud: lanudSelect.value,
            tanggal: tanggalInput.value,
            sektor: sektorInput.value,
            komoditas: komoditasInput.value.trim(),
            masaTanam: masaTanamInput.value,
            masaPanen: masaPanenInput.value,
            luas: parseAngka(luasInput.value),
            hasil: parseAngka(hasilInput.value),
            pelapor: pelaporInput.value.trim()
        };

        if (editingId !== null) {
            const idx = records.findIndex((r) => r.id === editingId);
            if (idx !== -1) {
                records[idx] = { ...records[idx], ...payload };
            }
            resetModeForm();
        } else {
            records.unshift({
                id: Date.now(),
                ...payload
            });
            form.reset();
            setDefaultDates();
            isiDropdownLanud("");
        }

        syncRecords();
        renderOutput();
    });

    tbody.addEventListener("click", (e) => {
        if (e.target.classList.contains("btn-edit")) {
            const id = Number(e.target.dataset.id);
            const target = records.find((r) => r.id === id);
            if (!target) return;

            const today = new Date().toISOString().slice(0, 10);
            editingId = id;
            judulForm.textContent = "Update Laporan";
            btnSimpanForm.textContent = "Update Laporan";
            btnBatalEdit.hidden = false;

            kodauSelect.value = target.kodau || "";
            isiDropdownLanud(target.kodau || "", target.lanud || "");
            tanggalInput.value = target.tanggal || today;
            sektorInput.value = target.sektor || "Pertanian";
            komoditasInput.value = target.komoditas || "";
            masaTanamInput.value = target.masaTanam || today;
            masaPanenInput.value = target.masaPanen || today;
            luasInput.value = parseAngka(target.luas);
            hasilInput.value = parseAngka(target.hasil);
            pelaporInput.value = target.pelapor || "";

            renderOutput();
            document.getElementById("bagian-input").scrollIntoView({ behavior: "smooth", block: "start" });
        } else if (e.target.classList.contains("btn-hapus")) {
            const id = Number(e.target.dataset.id);
            if (editingId === id) resetModeForm();
            records = records.filter((r) => r.id !== id);
            syncRecords();
            renderOutput();
        }
    });

    filterKodau.addEventListener("change", renderOutput);
    filterCari.addEventListener("input", renderOutput);

    if (
        typeof firebase !== "undefined" &&
        firebaseConfig.apiKey &&
        firebaseConfig.databaseURL
    ) {
        try {
            firebase.initializeApp(firebaseConfig);
            dbRef = firebase.database().ref(DB_PATH);
            isCloudActive = true;
            statusSinkron.textContent = "Terhubung Cloud Real-Time (Semua Pengguna)";
            statusSinkron.classList.add("online");

            dbRef.on("value", (snapshot) => {
                const val = snapshot.val();
                if (Array.isArray(val)) {
                    records = normalizeRecords(val);
                } else if (val && typeof val === "object") {
                    records = normalizeRecords(Object.values(val));
                } else {
                    records = [];
                }
                localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
                renderOutput();
            });
        } catch (err) {
            console.error("Inisialisasi Firebase gagal:", err);
        }
    }

    renderOutput();
});