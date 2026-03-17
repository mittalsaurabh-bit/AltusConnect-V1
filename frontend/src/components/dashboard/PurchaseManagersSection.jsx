import { useState, useEffect } from "react";
import { Search, Download, Loader2, Users, Building, Globe, Filter, ChevronLeft, ChevronRight, Sparkles, Database, TrendingUp, ChevronDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { api } from "@/lib/api";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function PurchaseManagersSection({ productName, sessionId }) {
  const [dbStatus, setDbStatus] = useState(null);
  
  // Industry mapping from AI
  const [industryMapping, setIndustryMapping] = useState(null);
  const [mappingLoading, setMappingLoading] = useState(false);
  
  // Search results
  const [summary, setSummary] = useState(null);
  const [leads, setLeads] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  
  // Filters
  const [selectedIndustries, setSelectedIndustries] = useState([]);
  const [selectedCountries, setSelectedCountries] = useState([]);
  const [keywordFilter, setKeywordFilter] = useState("");
  
  // UI state
  const [showFilters, setShowFilters] = useState(false);

  // Check database status on mount
  useEffect(() => {
    checkDatabaseStatus();
  }, []);

  const checkDatabaseStatus = async () => {
    try {
      const response = await api.get("/purchase-managers/status");
      setDbStatus(response.data);
    } catch (error) {
      setDbStatus({ total_records: 0 });
    }
  };

  const mapProductToIndustries = async () => {
    if (!productName) {
      toast.error("Please generate a product report first");
      return;
    }
    
    setMappingLoading(true);
    try {
      const response = await api.post(`/purchase-managers/map-industries?product_name=${encodeURIComponent(productName)}&session_id=${sessionId || 'pm-map'}`);
      setIndustryMapping(response.data);
      
      // Auto-select high relevance industries
      const highRelevance = response.data.relevant_industries
        ?.filter(i => i.relevance === "High")
        .map(i => i.industry) || [];
      setSelectedIndustries(highRelevance);
      
      toast.success("Industries mapped! Click 'Search Leads' to find purchase managers.");
    } catch (error) {
      toast.error("Failed to map industries");
    } finally {
      setMappingLoading(false);
    }
  };

  const searchLeads = async (page = 1) => {
    setSearchLoading(true);
    try {
      // Get summary first
      const summaryResponse = await api.post("/purchase-managers/summary", {
        product_name: productName,
        industries: selectedIndustries.length > 0 ? selectedIndustries : null,
        countries: selectedCountries.length > 0 ? selectedCountries : null,
        keywords: keywordFilter || null,
        page: 1,
        page_size: 50
      });
      setSummary(summaryResponse.data);
      
      // Get paginated results
      const searchResponse = await api.post("/purchase-managers/search", {
        product_name: productName,
        industries: selectedIndustries.length > 0 ? selectedIndustries : null,
        countries: selectedCountries.length > 0 ? selectedCountries : null,
        keywords: keywordFilter || null,
        page: page,
        page_size: 50
      });
      
      setLeads(searchResponse.data.results);
      setTotalPages(searchResponse.data.total_pages);
      setTotalCount(searchResponse.data.total_count);
      setCurrentPage(page);
      
    } catch (error) {
      toast.error("Search failed");
    } finally {
      setSearchLoading(false);
    }
  };

  const exportLeads = async () => {
    try {
      const response = await api.post("/purchase-managers/export", {
        product_name: productName,
        industries: selectedIndustries.length > 0 ? selectedIndustries : null,
        countries: selectedCountries.length > 0 ? selectedCountries : null,
        keywords: keywordFilter || productName,
        page: 1,
        page_size: 1000
      });
      
      // Download CSV
      const blob = new Blob([response.data.csv_data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `purchase_managers_${productName.replace(/\s+/g, '_')}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast.success(`Exported ${response.data.record_count} leads`);
    } catch (error) {
      toast.error("Export failed");
    }
  };

  const toggleIndustry = (industry) => {
    setSelectedIndustries(prev => 
      prev.includes(industry) 
        ? prev.filter(i => i !== industry)
        : [...prev, industry]
    );
  };

  const toggleCountry = (country) => {
    setSelectedCountries(prev => 
      prev.includes(country) 
        ? prev.filter(c => c !== country)
        : [...prev, country]
    );
  };

  const clearCountries = () => {
    setSelectedCountries([]);
  };

  // No data state
  if (!dbStatus || dbStatus.total_records === 0) {
    return (
      <div className="text-center py-16">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
          <Database className="h-10 w-10 text-slate-400" />
        </div>
        <h3 className="text-xl font-semibold text-slate-700 mb-2">No Purchase Managers Data</h3>
        <p className="text-slate-500 max-w-md mx-auto">
          The purchase managers database is not yet configured. Please contact the administrator.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Database Stats Header */}
      <div className="bg-gradient-to-r from-emerald-50 via-green-50 to-teal-50 rounded-2xl p-6 border border-green-200">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-lg">
            <Users className="h-6 w-6 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800">Global Purchase Managers Database</h3>
            <p className="text-sm text-slate-600">Find decision-makers for <span className="font-semibold text-green-700">{productName || "your product"}</span></p>
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white/70 backdrop-blur rounded-xl p-4 text-center border border-green-100">
            <p className="text-3xl font-bold text-green-700">{dbStatus.total_records?.toLocaleString()}</p>
            <p className="text-xs text-slate-600 mt-1">Total Contacts</p>
          </div>
          <div className="bg-white/70 backdrop-blur rounded-xl p-4 text-center border border-green-100">
            <p className="text-3xl font-bold text-emerald-700">{dbStatus.unique_industries}</p>
            <p className="text-xs text-slate-600 mt-1">Industries</p>
          </div>
          <div className="bg-white/70 backdrop-blur rounded-xl p-4 text-center border border-green-100">
            <p className="text-3xl font-bold text-teal-700">{dbStatus.unique_countries}</p>
            <p className="text-xs text-slate-600 mt-1">Countries</p>
          </div>
        </div>
      </div>

      {/* Step 1: Map Product to Industries */}
      {!industryMapping && (
        <div className="text-center py-12">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center">
            <Sparkles className="h-10 w-10 text-green-600" />
          </div>
          <h3 className="text-xl font-semibold text-slate-800 mb-2">Discover Relevant Buyers</h3>
          <p className="text-slate-500 mb-6 max-w-md mx-auto">
            AI will identify industries most likely to purchase <strong>{productName || "your product"}</strong>
          </p>
          <Button 
            onClick={mapProductToIndustries}
            disabled={mappingLoading || !productName}
            className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 text-lg font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all"
          >
            {mappingLoading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Analyzing Industries...
              </>
            ) : (
              <>
                <TrendingUp className="mr-2 h-5 w-5" />
                Find Buyers
              </>
            )}
          </Button>
        </div>
      )}

      {/* Industry Mapping Results - Improved Spacing & Styling */}
      {industryMapping && (
        <div className="space-y-6">
          <Card className="border-slate-300 shadow-md">
            <CardContent className="p-6">
              {/* Header */}
              <div className="mb-6">
                <h3 className="text-xl font-bold text-slate-800 mb-2">Filter Purchase Managers</h3>
                <p className="text-sm text-slate-600">Select industries and optionally filter by country to find relevant decision-makers</p>
              </div>

              {/* Selected Industries Display - More Prominent */}
              {selectedIndustries.length > 0 && (
                <div className="mb-6 p-4 bg-green-50 rounded-lg border-2 border-green-200">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-semibold text-green-800">Selected Industries ({selectedIndustries.length})</h4>
                    <button 
                      onClick={() => setSelectedIndustries([])}
                      className="text-xs text-green-700 hover:text-green-900 underline font-medium"
                    >
                      Clear all
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedIndustries.map((industry, idx) => (
                      <span 
                        key={idx}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium shadow-sm hover:bg-green-700 transition-colors"
                      >
                        {industry}
                        <button
                          onClick={() => toggleIndustry(industry)}
                          className="hover:bg-green-700 rounded-full p-0.5 transition-colors"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Filters Grid - Better Spacing */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                {/* Industry Dropdown - Enhanced */}
                <div className="space-y-2">
                  <Label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                    <Filter className="h-4 w-4 text-green-600" />
                    Select Industries *
                  </Label>
                  <Select onValueChange={(value) => toggleIndustry(value)}>
                    <SelectTrigger className="w-full h-11 border-2 border-slate-300 hover:border-green-500 focus:border-green-600 transition-colors">
                      <SelectValue placeholder="Choose industries..." />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {industryMapping.relevant_industries?.map((ind, idx) => (
                        <SelectItem 
                          key={idx} 
                          value={ind.industry}
                          className="py-3"
                        >
                          <div className="flex items-center justify-between w-full gap-3">
                            <span className="font-medium">{ind.industry}</span>
                            <div className="flex items-center gap-2">
                              {ind.relevance === "High" && (
                                <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-semibold">
                                  ★ High
                                </span>
                              )}
                              {selectedIndustries.includes(ind.industry) && (
                                <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-semibold">
                                  ✓ Selected
                                </span>
                              )}
                            </div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-slate-500 mt-1">
                    {industryMapping.relevant_industries?.length} industries available
                  </p>
                </div>

                {/* Country Dropdown - Enhanced */}
                <div className="space-y-2">
                  <Label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                    <Globe className="h-4 w-4 text-blue-600" />
                    Filter by Country (Optional)
                  </Label>
                  <Select onValueChange={(value) => toggleCountry(value)}>
                    <SelectTrigger className="w-full h-11 border-2 border-slate-300 hover:border-blue-500 focus:border-blue-600 transition-colors">
                      <SelectValue placeholder="All countries" />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {dbStatus?.countries?.map((country, idx) => (
                        <SelectItem key={idx} value={country} className="py-3">
                          <div className="flex items-center justify-between w-full">
                            <span>{country}</span>
                            {selectedCountries.includes(country) && (
                              <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold ml-2">
                                ✓
                              </span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedCountries.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selectedCountries.map((country, idx) => (
                        <span 
                          key={idx}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-md text-xs font-medium"
                        >
                          {country}
                          <button 
                            onClick={() => toggleCountry(country)} 
                            className="hover:bg-blue-200 rounded-full p-0.5"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                      <button 
                        onClick={clearCountries}
                        className="text-xs text-blue-600 hover:text-blue-800 underline font-medium ml-1"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                  <p className="text-xs text-slate-500 mt-1">
                    {selectedCountries.length > 0 ? `${selectedCountries.length} countries selected` : "Search in all countries"}
                  </p>
                </div>

                {/* Keywords Input - Enhanced */}
                <div className="space-y-2">
                  <Label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                    <Search className="h-4 w-4 text-purple-600" />
                    Additional Keywords (Optional)
                  </Label>
                  <Input
                    value={keywordFilter}
                    onChange={(e) => setKeywordFilter(e.target.value)}
                    placeholder="e.g., organic, bulk, premium..."
                    className="w-full h-11 border-2 border-slate-300 hover:border-purple-500 focus:border-purple-600 transition-colors"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Refine search with specific terms
                  </p>
                </div>
              </div>

              {/* Search Button - More Prominent */}
              <Button 
                onClick={() => searchLeads(1)}
                disabled={searchLoading || selectedIndustries.length === 0}
                className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white py-6 text-lg font-bold shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {searchLoading ? (
                  <>
                    <Loader2 className="mr-3 h-6 w-6 animate-spin" />
                    Searching {totalCount > 0 ? totalCount.toLocaleString() : ""} Leads...
                  </>
                ) : (
                  <>
                    <Search className="mr-3 h-6 w-6" />
                    {selectedIndustries.length > 0 
                      ? `Find Purchase Managers (${selectedIndustries.length} ${selectedIndustries.length === 1 ? 'Industry' : 'Industries'} Selected)`
                      : "Select Industries to Search"
                    }
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Summary Results - Improved Visibility */}
      {summary && (
        <div className="space-y-6">
          {/* Compact Stats - Better Spacing */}
          <Card className="border-slate-300 shadow-md">
            <CardContent className="p-6">
              <h3 className="text-lg font-bold text-slate-800 mb-4">Search Results</h3>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="text-center p-4 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl">
                  <p className="text-4xl font-bold text-green-700 mb-1">{summary.total_leads?.toLocaleString()}</p>
                  <p className="text-sm text-slate-600 font-medium">Decision Makers</p>
                </div>
                <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-sky-50 rounded-xl">
                  <p className="text-4xl font-bold text-blue-700 mb-1">{summary.total_companies?.toLocaleString()}</p>
                  <p className="text-sm text-slate-600 font-medium">Companies</p>
                </div>
                <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-violet-50 rounded-xl">
                  <p className="text-4xl font-bold text-purple-700 mb-1">{summary.industries_count}</p>
                  <p className="text-sm text-slate-600 font-medium">Industries</p>
                </div>
                <div className="text-center p-4 bg-gradient-to-br from-orange-50 to-amber-50 rounded-xl">
                  <p className="text-4xl font-bold text-orange-700 mb-1">{summary.countries_count}</p>
                  <p className="text-sm text-slate-600 font-medium">Countries</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Summary Table - Collapsible with Better Styling */}
          <details className="group">
            <summary className="flex items-center justify-between cursor-pointer bg-white p-5 rounded-xl border-2 border-slate-300 hover:border-green-500 hover:bg-slate-50 transition-all shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                  <Filter className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <span className="font-bold text-slate-800 text-lg">Detailed Breakdown</span>
                  <p className="text-xs text-slate-600">View by industry & country</p>
                </div>
              </div>
              <ChevronDown className="h-6 w-6 text-slate-500 group-open:rotate-180 transition-transform" />
            </summary>
            <Card className="border-slate-300 mt-3 shadow-md">
              <CardContent className="p-6">
                <div className="overflow-x-auto rounded-lg border-2 border-slate-200">
                  <table className="w-full text-sm">
                    <thead className="bg-gradient-to-r from-slate-100 to-slate-50 sticky top-0">
                      <tr>
                        <th className="py-4 px-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wide">Industry</th>
                        <th className="py-4 px-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wide">Country</th>
                        <th className="py-4 px-4 text-right text-xs font-bold text-slate-700 uppercase tracking-wide">Companies</th>
                        <th className="py-4 px-4 text-right text-xs font-bold text-slate-700 uppercase tracking-wide">Decision Makers</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.summary?.slice(0, 25).map((row, idx) => (
                        <tr key={idx} className="border-b border-slate-200 hover:bg-green-50/50 transition-colors">
                          <td className="py-3 px-4 font-semibold text-slate-800">{row.industry || "N/A"}</td>
                          <td className="py-3 px-4 text-slate-600">{row.country || "N/A"}</td>
                          <td className="py-3 px-4 text-right font-medium text-slate-700">{row.company_count?.toLocaleString()}</td>
                          <td className="py-3 px-4 text-right font-bold text-green-600 text-base">{row.decision_maker_count?.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </details>
        </div>
      )}

      {/* Leads Table - Improved Data Visibility */}
      {leads.length > 0 && (
        <Card className="border-slate-300 shadow-md">
          <CardContent className="p-6">
            {/* Header with Export */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-2xl font-bold text-slate-800">Purchase Manager Leads</h3>
                <p className="text-sm text-slate-600 mt-1">
                  Showing <span className="font-bold text-green-600">{leads.length}</span> of{" "}
                  <span className="font-bold text-green-600">{totalCount.toLocaleString()}</span> total results
                </p>
              </div>
              <Button 
                onClick={exportLeads}
                variant="outline"
                className="gap-2 border-2 border-green-600 text-green-700 hover:bg-green-50 font-semibold px-6 py-5 text-base"
              >
                <Download className="h-5 w-5" />
                Export to CSV
              </Button>
            </div>

            {/* Leads Table - Better Spacing & Visibility */}
            <div className="overflow-x-auto border-2 rounded-xl border-slate-300 shadow-sm">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-slate-800 to-slate-700 text-white">
                  <tr>
                    <th className="py-4 px-4 text-left text-xs font-bold uppercase tracking-wide">Name</th>
                    <th className="py-4 px-4 text-left text-xs font-bold uppercase tracking-wide">Title</th>
                    <th className="py-4 px-4 text-left text-xs font-bold uppercase tracking-wide">Company</th>
                    <th className="py-4 px-4 text-left text-xs font-bold uppercase tracking-wide">Industry</th>
                    <th className="py-4 px-4 text-left text-xs font-bold uppercase tracking-wide">Country</th>
                    <th className="py-4 px-4 text-left text-xs font-bold uppercase tracking-wide">Email</th>
                    <th className="py-4 px-4 text-left text-xs font-bold uppercase tracking-wide">LinkedIn</th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {leads.map((lead, idx) => (
                    <tr 
                      key={idx} 
                      className={`border-b-2 border-slate-100 hover:bg-green-50 transition-colors ${
                        idx % 2 === 0 ? "bg-white" : "bg-slate-50"
                      }`}
                    >
                      <td className="py-4 px-4">
                        <div className="font-bold text-slate-800 text-base">
                          {lead.first_name} {lead.last_name}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="text-sm text-slate-700 font-medium max-w-xs">
                          {lead.title || "—"}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-semibold text-slate-800 max-w-xs">
                          {lead.company}
                        </div>
                        {lead.employees && (
                          <div className="text-xs text-slate-500 mt-1">
                            {lead.employees} employees
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <span className="inline-block px-3 py-1.5 bg-green-100 text-green-700 rounded-lg text-sm font-medium">
                          {lead.industry}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <span className="inline-block px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg text-sm font-semibold">
                          {lead.country}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        {lead.email ? (
                          <a 
                            href={`mailto:${lead.email}`} 
                            className="text-blue-600 hover:text-blue-800 font-medium text-sm hover:underline"
                          >
                            {lead.email}
                          </a>
                        ) : (
                          <span className="text-slate-400 text-sm">—</span>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        {lead.linkedin_url ? (
                          <a 
                            href={lead.linkedin_url} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-semibold text-sm hover:underline"
                          >
                            View Profile
                          </a>
                        ) : (
                          <span className="text-slate-400 text-sm">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination - Enhanced */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-8 pt-6 border-t-2 border-slate-200">
                <div className="text-sm text-slate-600">
                  Page <span className="font-bold text-lg text-slate-800">{currentPage}</span> of{" "}
                  <span className="font-bold text-lg text-slate-800">{totalPages.toLocaleString()}</span>
                </div>
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => searchLeads(currentPage - 1)}
                    disabled={currentPage === 1 || searchLoading}
                    className="gap-2 border-2 border-slate-300 hover:border-green-600 hover:bg-green-50 disabled:opacity-50 px-6 py-5"
                  >
                    <ChevronLeft className="h-5 w-5" />
                    <span className="font-semibold">Previous</span>
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => searchLeads(currentPage + 1)}
                    disabled={currentPage === totalPages || searchLoading}
                    className="gap-2 border-2 border-slate-300 hover:border-green-600 hover:bg-green-50 disabled:opacity-50 px-6 py-5"
                  >
                    <span className="font-semibold">Next</span>
                    <ChevronRight className="h-5 w-5" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default PurchaseManagersSection;
