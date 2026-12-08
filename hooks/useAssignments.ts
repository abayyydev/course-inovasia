import { useState, useEffect, useCallback, useRef } from 'react';
import Cookies from 'js-cookie';

export interface AssignmentData {
    assignment_id: number;
    owner_id: number;
    customer_id: number;
    course_id?: number | string; // ✨ TAMBAHAN: Untuk relasi database
    date: string;
    course: string;
    project_title: string;
    git_repo_url?: string;
    git_repo?: string; 
    deployment_url?: string;
    description: string;
    evaluation_score: number | string;
    comment: string;
    reviewed: 'yes' | 'no';
    [key: string]: any; 
}

// ✨ FIX: Menerima courseId sebagai argumen opsional
export const useAssignments = (courseId?: number | string) => {
    const [assignments, setAssignments] = useState<AssignmentData[]>([]);
    const assignmentsRef = useRef<AssignmentData[]>([]);
    assignmentsRef.current = assignments;
    const [loading, setLoading] = useState(true);

    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalRecords, setTotalRecords] = useState(0);

    const [searchQuery, setSearchQuery] = useState("");
    const [isSearching, setIsSearching] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    const getAuthData = () => {
        if (typeof window === 'undefined') return null; 
        let customerId: string | number | undefined;
        let ownerId: string | number | undefined = process.env.NEXT_PUBLIC_OWNER_ID || 4409;

        try {
            const sessionStr = localStorage.getItem('user_profile');
            if (sessionStr) {
                const user = JSON.parse(sessionStr);
                customerId = user.customer_id || user.id || user.user_id;
                if (user.owner_id) ownerId = user.owner_id;
            }
        } catch (_) {}

        if (!customerId) {
            const cookieVal = Cookies.get('auth_session') || Cookies.get('token');
            if (cookieVal && !isNaN(Number(cookieVal))) {
                customerId = cookieVal;
            }
        }
        return { owner_id: Number(ownerId), customer_id: Number(customerId) };
    };

    const fetchAssignments = useCallback(async (page: number, search: string, options?: { silent?: boolean }) => {
        if (!options?.silent) {
            setLoading(true);
        }
        try {
            const auth = getAuthData();
            if (!auth || !auth.customer_id) {
                if (!options?.silent) setLoading(false);
                return;
            }

            // ✨ FIX: Tambahkan parameter courseId & anti-cache timestamp ke URL jika ada
            let targetUrl = `/api/assignments/get-table?customerId=${auth.customer_id}&page=${page}&search=${encodeURIComponent(search)}&t=${Date.now()}`;
            if (courseId) {
                targetUrl += `&courseId=${courseId}`;
            }
            
            const res = await fetch(targetUrl, {
                cache: 'no-store',
                headers: {
                    'Pragma': 'no-cache',
                    'Cache-Control': 'no-cache',
                }
            });
            const result = await res.json();

            if (!res.ok) throw new Error(result.error || result.message || "Gagal mengambil data");

            const payload = result?.data || result; 
            const activeData = payload?.tableData || [];

            // ✨ OPTIMISTIC MERGE: Pertahankan item optimistik lokal yang masih pending (< 0)
            setAssignments((prev) => {
                const pendingOptimistic = prev.filter((item) => item.assignment_id < 0);
                if (pendingOptimistic.length === 0) return activeData;

                // Hindari duplikasi jika server sudah mengembalikan item dengan judul & course yang sama
                const filteredActiveData = activeData.filter((serverItem: AssignmentData) =>
                    !pendingOptimistic.some(
                        (opt) =>
                            opt.project_title === serverItem.project_title &&
                            String(opt.course_id || '') === String(serverItem.course_id || '')
                    )
                );
                return [...pendingOptimistic, ...filteredActiveData];
            });

            setTotalPages(payload?.totalPages || 1);
            setTotalRecords(() => {
                const pendingCount = assignmentsRef.current.filter((item) => item.assignment_id < 0).length;
                return (payload?.totalRecords || activeData.length || 0) + pendingCount;
            });
            setCurrentPage(payload?.currentPage || page || 1);

        } catch (error: any) {
            console.error("Fetch Assignments Error:", error.message);
            if (!options?.silent) {
                setAssignments([]);
            }
        } finally {
            if (!options?.silent) {
                setLoading(false);
            }
            setIsSearching(false);
        }
    }, [courseId]); 

    useEffect(() => {
        if (searchQuery === "") {
            fetchAssignments(currentPage, "");
        }
    }, [currentPage, fetchAssignments, searchQuery]);

    useEffect(() => {
        if (searchQuery === "") {
            setIsSearching(false);
            setCurrentPage(1);
            return;
        }

        setIsSearching(true);
        const delayDebounceFn = setTimeout(() => {
            setCurrentPage(1);
            fetchAssignments(1, searchQuery);
        }, 500);

        return () => clearTimeout(delayDebounceFn);
    }, [searchQuery, fetchAssignments]);


    const submitAssignment = async (mode: 'add' | 'edit', data: Partial<AssignmentData>) => {
        setIsProcessing(true);
        const previousAssignments = [...assignments];
        const previousTotalRecords = totalRecords;
        let tempId = -Math.floor(Date.now() + Math.random() * 1000);

        try {
            const auth = getAuthData();
            if (!auth || !auth.customer_id) throw new Error("Sesi tidak valid, silakan login ulang.");
            const { owner_id, customer_id } = auth;

            const dateObj = new Date();
            const todayFormatted = `${String(dateObj.getDate()).padStart(2, '0')}/${String(dateObj.getMonth() + 1).padStart(2, '0')}/${dateObj.getFullYear()}`;

            const payload: Record<string, any> = {
                owner_id: data.owner_id || owner_id,
                customer_id: customer_id,
                course_id: courseId || data.course_id,
                date: data.date || todayFormatted,
                project_title: data.project_title || '',
                git_repo_url: data.git_repo_url || data.git_repo || '',
                deployment_url: data.deployment_url || '',
                description: data.description || ''
            };

            const url = mode === 'add' ? `/api/assignments/crud` : `/api/assignments/crud?id=${data.assignment_id}`;
            const method = mode === 'add' ? 'POST' : 'PUT';

            // ── OPTIMISTIC UPDATE (INSTANT 0MS) ───────────────────────────
            if (mode === 'add') {
                const optimisticItem: AssignmentData = {
                    assignment_id: tempId,
                    owner_id: payload.owner_id,
                    customer_id: payload.customer_id,
                    course_id: payload.course_id,
                    date: payload.date,
                    course: data.course || 'Project',
                    project_title: payload.project_title,
                    git_repo_url: payload.git_repo_url,
                    git_repo: payload.git_repo_url,
                    deployment_url: payload.deployment_url,
                    description: payload.description,
                    evaluation_score: '',
                    comment: '',
                    reviewed: 'no',
                    isOptimistic: true,
                };
                setAssignments(prev => [optimisticItem, ...prev]);
                setTotalRecords(prev => prev + 1);

                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('ngodingai_assignment_updated', {
                        detail: { action: 'add', item: optimisticItem }
                    }));
                }
            } else {
                setAssignments(prev =>
                    prev.map(item =>
                        item.assignment_id === data.assignment_id
                            ? {
                                ...item,
                                project_title: payload.project_title,
                                git_repo_url: payload.git_repo_url,
                                git_repo: payload.git_repo_url,
                                deployment_url: payload.deployment_url,
                                description: payload.description,
                                date: payload.date,
                              }
                            : item
                    )
                );

                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('ngodingai_assignment_updated', {
                        detail: { action: 'edit', id: data.assignment_id }
                    }));
                }
            }
            // ─────────────────────────────────────────────────────────────

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const result = await res.json();

            if (!res.ok) {
                setAssignments(previousAssignments);
                setTotalRecords(previousTotalRecords);
                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('ngodingai_assignment_updated', { detail: { action: 'rollback' } }));
                }
                throw new Error(result.error || "Gagal menyimpan data ke server");
            }

            // Ganti ID sementara dengan ID server jika ada
            const newId = result?.data?.id || result?.data?.assignment_id || result?.id || result?.assignment_id || null;
            if (mode === 'add' && newId) {
                setAssignments(prev =>
                    prev.map(item => item.assignment_id === tempId ? { ...item, assignment_id: Number(newId), isOptimistic: false } : item)
                );
            }

            // Refetch fresh table data dari server secara silent di background
            await fetchAssignments(1, searchQuery, { silent: true });

            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('ngodingai_assignment_updated', {
                    detail: { action: 'synced', id: newId || tempId }
                }));
            }

            return {
                success: true,
                message: mode === 'add' ? 'Tugas baru berhasil ditambahkan!' : 'Perubahan tugas berhasil disimpan!'
            };
        } catch (error: any) {
            setAssignments(previousAssignments);
            setTotalRecords(previousTotalRecords);
            return { success: false, message: error.message || 'Terjadi kesalahan sistem.' };
        } finally {
            setIsProcessing(false);
        }
    };

    const deleteAssignment = async (id: number) => {
        setIsProcessing(true);
        const previousAssignments = [...assignments];
        const previousTotalRecords = totalRecords;

        try {
            // Optimistic remove langsung dari UI
            setAssignments((prevData) => prevData.filter((item) => item.assignment_id !== id));
            setTotalRecords((prev) => Math.max(0, prev - 1));

            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('ngodingai_assignment_updated', {
                    detail: { action: 'delete', id }
                }));
            }

            const payload = { visibility: 'no' };
            const res = await fetch(`/api/assignments/crud?id=${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const result = await res.json();

            if (res.ok) {
                // Refetch fresh data dari server secara silent
                await fetchAssignments(currentPage, searchQuery, { silent: true });
                return { success: true, message: 'Tugas berhasil dihapus!' };
            } else {
                // Rollback jika server menolak
                setAssignments(previousAssignments);
                setTotalRecords(previousTotalRecords);
                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('ngodingai_assignment_updated', { detail: { action: 'rollback' } }));
                }
                return { success: false, message: result.error || 'Gagal menghapus tugas.' };
            }
        } catch (error: any) {
            console.error("Delete Error:", error);
            setAssignments(previousAssignments);
            setTotalRecords(previousTotalRecords);
            return { success: false, message: 'Terjadi kesalahan jaringan (Timeout).' };
        } finally {
            setIsProcessing(false);
        }
    };

    return {
        assignments, loading, isProcessing,
        currentPage, setCurrentPage,
        totalPages, totalRecords,
        searchQuery, setSearchQuery, isSearching,
        submitAssignment, deleteAssignment, fetchAssignments
    };
};
