<?php
namespace App\Services\Robot;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\ValidationException;
use Symfony\Component\Process\Process;
use PhpOffice\PhpSpreadsheet\Reader\Xlsx;
use ZipArchive;
class KnowledgeImportService {
    public function text(UploadedFile $file): string {
        $ext=strtolower($file->getClientOriginalExtension()); $path=$file->getRealPath();
        try {
            if(in_array($ext,['docx','xlsx'],true)) $this->checkArchive($path);
            switch($ext){
                case 'txt': $text=file_get_contents($path); break;
                case 'csv':
                    $handle=fopen($path,'rb'); $lines=[];
                    try { while(($row=fgetcsv($handle))!==false && count($lines)<500) $lines[]=implode(' | ',$row); }
                    finally {fclose($handle);} $text=implode("\n",$lines); break;
                case 'docx':
                    $zip=new ZipArchive(); if($zip->open($path)!==true) throw new \RuntimeException();
                    try {$xml=$zip->getFromName('word/document.xml');} finally {$zip->close();}
                    if(!$xml || stripos($xml,'<!DOCTYPE')!==false) throw new \RuntimeException();
                    $doc=new \DOMDocument(); if(!@$doc->loadXML($xml,LIBXML_NONET)) throw new \RuntimeException();
                    $xp=new \DOMXPath($doc);$xp->registerNamespace('w','http://schemas.openxmlformats.org/wordprocessingml/2006/main');
                    $lines=[]; foreach($xp->query('//w:p') as $para){$line='';foreach($xp->query('.//w:t',$para) as $node)$line.=$node->textContent;$lines[]=$line;} $text=implode("\n",$lines);break;
                case 'xlsx':
                    $reader=new Xlsx();$reader->setReadDataOnly(true);$reader->setReadFilter(new class implements \PhpOffice\PhpSpreadsheet\Reader\IReadFilter {public function readCell($columnAddress,$row,$worksheetName=''){return $row<=500 && strlen($columnAddress)===1;}});
                    $names=$reader->listWorksheetNames($path);$reader->setLoadSheetsOnly([$names[0]]);$book=$reader->load($path);
                    try {$lines=[];foreach($book->getActiveSheet()->toArray('',false,false,false) as $row)$lines[]=implode(' | ',array_map(fn($v)=>(string)$v,$row));$text=implode("\n",$lines);}finally{$book->disconnectWorksheets();}break;
                case 'pdf':
                    $process=new Process(['pdftotext','-enc','UTF-8','-layout',$path,'-']);$process->setTimeout(20);$process->mustRun();$text=$process->getOutput();break;
                default: throw new \RuntimeException();
            }
            $text=trim(str_replace("\0",'',(string)$text));
            if(!mb_check_encoding($text,'UTF-8') || $text==='' || mb_strlen($text)>50000) throw new \RuntimeException();
            return $text;
        } catch(\Throwable $e){throw ValidationException::withMessages(['file'=>'อ่านไฟล์ไม่ได้ ข้อความว่าง/เกิน 50,000 ตัวอักษร หรือไฟล์ไม่รองรับ (PDF ต้องมี pdftotext และข้อความที่เลือกได้)']);}
    }
    private function checkArchive(string $path): void {
        $zip=new ZipArchive();if($zip->open($path)!==true)throw new \RuntimeException();
        try { $size=0;if($zip->numFiles>1000)throw new \RuntimeException();for($i=0;$i<$zip->numFiles;$i++){ $stat=$zip->statIndex($i);$size+=$stat['size'];if($size>20000000)throw new \RuntimeException(); } }finally{$zip->close();}
    }
}
