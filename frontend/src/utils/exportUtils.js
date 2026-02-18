import jsPDF from 'jspdf';
import 'jspdf-autotable';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export const exportToPDF = async () => {
  try {
    // Fetch export data from API
    const response = await fetch(`${API_URL}/api/export`, {
      credentials: 'include',
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch export data');
    }
    
    const data = await response.json();
    const { user, tasks, categories } = data;
    
    // Create PDF
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    
    // Header
    doc.setFillColor(10, 10, 10);
    doc.rect(0, 0, pageWidth, 40, 'F');
    
    doc.setTextColor(255, 0, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('NEONNEXUS', 14, 20);
    
    doc.setTextColor(0, 255, 255);
    doc.setFontSize(10);
    doc.text('TASK EXPORT REPORT', 14, 30);
    
    // User Stats
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.text(`${user.name} | Level ${user.level} | ${user.xp} XP | ${user.streak_days} Day Streak`, pageWidth - 14, 25, { align: 'right' });
    
    // Date
    doc.setTextColor(150, 150, 150);
    doc.setFontSize(8);
    doc.text(`Generated: ${new Date().toLocaleString()}`, pageWidth - 14, 35, { align: 'right' });
    
    // Summary Section
    let yPos = 50;
    
    const pendingTasks = tasks.filter(t => t.status === 'pending').length;
    const inProgressTasks = tasks.filter(t => t.status === 'in_progress').length;
    const completedTasks = tasks.filter(t => t.status === 'completed').length;
    
    doc.setFillColor(30, 30, 30);
    doc.rect(14, yPos, pageWidth - 28, 25, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.text('SUMMARY', 20, yPos + 10);
    
    doc.setFontSize(10);
    doc.setTextColor(252, 238, 10);
    doc.text(`Pending: ${pendingTasks}`, 20, yPos + 20);
    doc.setTextColor(0, 255, 255);
    doc.text(`In Progress: ${inProgressTasks}`, 70, yPos + 20);
    doc.setTextColor(0, 255, 0);
    doc.text(`Completed: ${completedTasks}`, 130, yPos + 20);
    doc.setTextColor(255, 255, 255);
    doc.text(`Total: ${tasks.length}`, 180, yPos + 20);
    
    yPos += 35;
    
    // Tasks Table
    doc.setTextColor(255, 0, 255);
    doc.setFontSize(14);
    doc.text('TASKS', 14, yPos);
    yPos += 5;
    
    // Prepare table data
    const tableData = tasks.map(task => [
      task.title.substring(0, 30) + (task.title.length > 30 ? '...' : ''),
      task.category_name || 'Uncategorized',
      task.priority.toUpperCase(),
      task.status.replace('_', ' ').toUpperCase(),
      task.due_date ? new Date(task.due_date).toLocaleDateString() : '-',
      task.subtasks?.length || 0
    ]);
    
    doc.autoTable({
      startY: yPos,
      head: [['Title', 'Category', 'Priority', 'Status', 'Due Date', 'Subtasks']],
      body: tableData,
      theme: 'grid',
      headStyles: {
        fillColor: [255, 0, 255],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        fontSize: 9
      },
      bodyStyles: {
        fillColor: [20, 20, 20],
        textColor: [200, 200, 200],
        fontSize: 8
      },
      alternateRowStyles: {
        fillColor: [30, 30, 30]
      },
      columnStyles: {
        0: { cellWidth: 50 },
        1: { cellWidth: 30 },
        2: { cellWidth: 25 },
        3: { cellWidth: 30 },
        4: { cellWidth: 25 },
        5: { cellWidth: 20 }
      },
      didParseCell: function(data) {
        // Color code priority
        if (data.column.index === 2 && data.section === 'body') {
          const priority = data.cell.raw?.toLowerCase();
          if (priority === 'urgent') {
            data.cell.styles.textColor = [255, 0, 0];
          } else if (priority === 'high') {
            data.cell.styles.textColor = [255, 102, 0];
          } else if (priority === 'medium') {
            data.cell.styles.textColor = [252, 238, 10];
          } else if (priority === 'low') {
            data.cell.styles.textColor = [0, 255, 0];
          }
        }
        // Color code status
        if (data.column.index === 3 && data.section === 'body') {
          const status = data.cell.raw?.toLowerCase();
          if (status === 'completed') {
            data.cell.styles.textColor = [0, 255, 0];
          } else if (status === 'in progress') {
            data.cell.styles.textColor = [0, 255, 255];
          } else if (status === 'pending') {
            data.cell.styles.textColor = [252, 238, 10];
          }
        }
      }
    });
    
    // Footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFillColor(10, 10, 10);
      doc.rect(0, doc.internal.pageSize.getHeight() - 15, pageWidth, 15, 'F');
      doc.setTextColor(100, 100, 100);
      doc.setFontSize(8);
      doc.text(`Page ${i} of ${pageCount}`, pageWidth / 2, doc.internal.pageSize.getHeight() - 5, { align: 'center' });
      doc.text('NeonNexus Task Manager', 14, doc.internal.pageSize.getHeight() - 5);
    }
    
    // Save PDF
    doc.save(`neonnexus-tasks-${new Date().toISOString().split('T')[0]}.pdf`);
    
    return true;
  } catch (error) {
    console.error('Error exporting PDF:', error);
    throw error;
  }
};

export const exportToJSON = async () => {
  try {
    const response = await fetch(`${API_URL}/api/export`, {
      credentials: 'include',
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch export data');
    }
    
    const data = await response.json();
    
    // Create and download JSON file
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neonnexus-tasks-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    return true;
  } catch (error) {
    console.error('Error exporting JSON:', error);
    throw error;
  }
};
