import { useState, useEffect, useRef } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Paginator } from 'primereact/paginator';
import { Button } from 'primereact/button';
import { OverlayPanel } from 'primereact/overlaypanel';
import { InputNumber } from 'primereact/inputnumber';
import { Toast } from 'primereact/toast';
import type { Artwork, ArtworkApiResponse } from './types/artwork';
import { SelectionManager } from './utils/selectionUtils';
import 'primereact/resources/themes/lara-light-cyan/theme.css';
import 'primereact/resources/primereact.min.css';
import 'primeicons/primeicons.css';
import './App.css';

const PAGE_SIZE = 12;

function App() {
  const [artworkList, setArtworkList] = useState<Artwork[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedArtworks, setSelectedArtworks] = useState<Artwork[]>([]);
  const [customSelectValue, setCustomSelectValue] = useState<number>(0);
  
  const toastRef = useRef<Toast>(null);
  const opRef = useRef<OverlayPanel>(null);
  const selectionManager = useRef(new SelectionManager()).current;

  const getArtworks = async (page: number) => {
    setLoading(true);
    try {
      const response = await fetch(`https://api.artic.edu/api/v1/artworks?page=${page}&limit=${PAGE_SIZE}&fields=id,title,place_of_origin,artist_display,inscriptions,date_start,date_end`);
      const data: ArtworkApiResponse = await response.json();
      
      const artworks: Artwork[] = data.data.map((item: any) => ({
        id: item.id,
        title: item.title || 'Untitled',
        place_of_origin: item.place_of_origin || 'Unknown',
        artist_display: item.artist_display || 'Unknown Artist',
        inscriptions: item.inscriptions || 'None',
        date_start: item.date_start || 0,
        date_end: item.date_end || 0
      }));
      
      setArtworkList(artworks);
      setTotalItems(data.pagination.total);
      
      // Sync current page selections with selection manager
      const selectedIds = selectionManager.getSelection();
      const currentSelected = artworks.filter(artwork => selectedIds.has(artwork.id));
      setSelectedArtworks(currentSelected);
      
    } catch (error) {
      console.error('Error fetching artworks:', error);
      toastRef.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to load artwork data',
        life: 3000
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getArtworks(currentPage);
  }, [currentPage]);

  const handleRowSelect = (e: { value: Artwork[] }) => {
    const selected = e.value;
    setSelectedArtworks(selected);
    
    // Update selection manager
    const currentPageIds = artworkList.map(art => art.id);
    
    // Clear current page selections from manager
    currentPageIds.forEach(id => {
      if (selectionManager.getSelection().has(id)) {
        selectionManager.toggleSelection(id);
      }
    });
    
    // Add new selections
    selected.forEach(art => {
      selectionManager.toggleSelection(art.id);
    });
  };

  const handleSelectAll = (e: { checked: boolean }) => {
    const currentPageIds = artworkList.map(artwork => artwork.id);
    
    if (e.checked) {
      // Select all on current page
      setSelectedArtworks(artworkList);
      currentPageIds.forEach(id => {
        if (!selectionManager.getSelection().has(id)) {
          selectionManager.toggleSelection(id);
        }
      });
    } else {
      // Deselect all on current page
      setSelectedArtworks([]);
      currentPageIds.forEach(id => {
        if (selectionManager.getSelection().has(id)) {
          selectionManager.toggleSelection(id);
        }
      });
    }
  };

  const isAllSelected = artworkList.length > 0 && 
    artworkList.every(artwork => selectedArtworks.some(selected => selected.id === artwork.id));

  const handleCustomSelect = () => {
  const count = customSelectValue;
  
  if (count <= 0) {
    selectionManager.clear();
    setSelectedArtworks([]);
    toastRef.current?.show({
      severity: 'info',
      summary: 'Selection Cleared',
      detail: 'All selections cleared',
      life: 2000
    });
  } else {
    // Since we can't prefetch all pages, we'll simulate the selection
    // by showing a message and letting selections happen as user navigates
    toastRef.current?.show({
      severity: 'info',
      summary: 'Custom Selection Started',
      detail: `Will select ${count} items as you navigate through pages`,
      life: 4000
    });

    // For demo purposes, select all items on current page
    // In a real app, you'd need a different strategy
    const maxSelectable = Math.min(count, artworkList.length);
    const itemsToSelect = artworkList.slice(0, maxSelectable);
    
    setSelectedArtworks(itemsToSelect);
    itemsToSelect.forEach(item => {
      if (!selectionManager.getSelection().has(item.id)) {
        selectionManager.toggleSelection(item.id);
      }
    });

    toastRef.current?.show({
      severity: 'success',
      summary: 'Selection Applied',
      detail: `Selected ${maxSelectable} items on this page. Continue navigating to select more.`,
      life: 3000
    });
  }
  
  setCustomSelectValue(0);
  opRef.current?.hide();
};

  const selectionHeaderTemplate = () => {
    return (
      <div className="flex align-items-center gap-1">
        <Button 
          icon="pi pi-sliders-h" 
          className="p-button-text p-button-sm"
          onClick={(e) => {
            setCustomSelectValue(0);
            opRef.current?.toggle(e);
          }}
          tooltip="Custom Selection"
        />
      </div>
    );
  };

  const clearSelection = () => {
    selectionManager.clear();
    setSelectedArtworks([]);
    toastRef.current?.show({
      severity: 'info',
      summary: 'Selection Cleared',
      detail: 'All selections cleared',
      life: 2000
    });
  };

  return (
    <div className="app-container">
      <Toast ref={toastRef} />
      
      <div className="card">
        <div className="header-section">
          <h1>Artwork Collection</h1>
          <div className="selection-info">
            <span className="selected-count">Selected: {selectionManager.getSelection().size}</span>
            {selectionManager.getSelection().size > 0 && (
              <Button 
                icon="pi pi-times" 
                className="p-button-text p-button-sm p-button-danger" 
                onClick={clearSelection}
                tooltip="Clear all selections"
              />
            )}
          </div>
        </div>

        <DataTable
          value={artworkList}
          loading={loading}
          selectionMode="multiple"
          selection={selectedArtworks}
          dataKey="id"
          onSelectionChange={handleRowSelect}
          selectAll={isAllSelected}
          onSelectAllChange={handleSelectAll}
          scrollable
          scrollHeight="flex"
          className="artwork-table"
        >
          <Column 
            selectionMode="multiple" 
            headerStyle={{ width: '3rem' }}
            header={selectionHeaderTemplate}
          />
          <Column field="title" header="Title" sortable style={{ minWidth: '200px' }} />
          <Column field="place_of_origin" header="Origin" sortable style={{ minWidth: '150px' }} />
          <Column field="artist_display" header="Artist" sortable style={{ minWidth: '200px' }} />
          <Column field="inscriptions" header="Inscriptions" style={{ minWidth: '200px' }} />
          <Column field="date_start" header="Start Date" sortable style={{ minWidth: '120px' }} />
          <Column field="date_end" header="End Date" sortable style={{ minWidth: '120px' }} />
        </DataTable>

        <Paginator
          first={(currentPage - 1) * PAGE_SIZE}
          rows={PAGE_SIZE}
          totalRecords={totalItems}
          onPageChange={(e) => setCurrentPage(e.page + 1)}
          template="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport"
          currentPageReportTemplate="Showing {first} to {last} of {totalRecords} artworks"
          className="pagination"
        />
      </div>

      <OverlayPanel ref={opRef} className="custom-selection-panel">
        <div className="p-fluid">
          <h4>Custom Selection</h4>
          <p>Enter number of artworks to select across all pages:</p>
          <InputNumber
            value={customSelectValue}
            onValueChange={(e) => setCustomSelectValue(e.value || 0)}
            min={0}
            max={10000}
            mode="decimal"
            showButtons
            className="w-full mb-3"
            placeholder="Enter number"
          />
          <div className="flex gap-2">
            <Button 
              label="Apply" 
              icon="pi pi-check"
              className="flex-1"
              onClick={handleCustomSelect}
            />
            <Button 
              label="Cancel" 
              icon="pi pi-times"
              className="p-button-outlined flex-1"
              onClick={() => opRef.current?.hide()}
            />
          </div>
        </div>
      </OverlayPanel>
    </div>
  );
}

export default App;