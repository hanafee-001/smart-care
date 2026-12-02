<?php
namespace App\Services\Robot;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\Process\Process;
use PhpOffice\PhpSpreadsheet\Reader\Xlsx;
use ZipArchive;
class KnowledgeImportService {
    public function records(UploadedFile $file): array {
        $ext = strtolower($file->getClientOriginalExtension());
        if (in_array($ext, ['csv', 'xlsx'], true)) {
            $structured = $this->parseStructuredRows($file, $ext);
            if ($structured !== null) {
                return $structured;
            }
        }
        return [[
            'kind' => 'article',
            'title' => Str::limit(pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME), 250, ''),
            'question' => null,
            'answer' => $this->text($file),
            'source_label' => Str::limit($file->getClientOriginalName(), 250, ''),
            'category' => null,
            'tags' => null,
            'visibility' => 'internal',
        ]];
    }

    private function parseStructuredRows(UploadedFile $file, string $ext): ?array {
        $path = $file->getRealPath();
        $rows = [];
        try {
            if ($ext === 'xlsx') {
                $this->checkArchive($path);
                $reader = new Xlsx();
                $reader->setReadDataOnly(true);
                $reader->setReadFilter(new class implements \PhpOffice\PhpSpreadsheet\Reader\IReadFilter {
                    public function readCell($columnAddress, $row, $worksheetName = '') { return $row <= 501 && strlen($columnAddress) === 1; }
                });
                $names = $reader->listWorksheetNames($path);
                $reader->setLoadSheetsOnly([$names[0]]);
                $book = $reader->load($path);
                try { $rows = $book->getActiveSheet()->toArray('', false, false, false); }
                finally { $book->disconnectWorksheets(); }
            } else {
                $handle = fopen($path, 'rb');
                try {
                    while (($row = fgetcsv($handle)) !== false && count($rows) < 501) {
                        $rows[] = $row;
                    }
                } finally { fclose($handle); }
            }
        } catch (\Throwable $e) {
            return null;
        }

        if (count($rows) < 2) {
            return null;
        }

        $header = array_map(function ($cell) {
            $v = preg_replace('/^\xEF\xBB\xBF/u', '', trim((string) $cell));
            return mb_strtolower($v);
        }, $rows[0]);

        $aliases = [
            'title' => ['title', 'หัวข้อ', 'ชื่อเรื่อง'],
            'answer' => ['answer', 'คำตอบ', 'เนื้อหา', 'รายละเอียด', 'content'],
            'question' => ['question', 'คำถาม'],
            'kind' => ['kind', 'ประเภท'],
            'category' => ['category', 'หมวดหมู่'],
            'tags' => ['tags', 'แท็ก'],
            'source_label' => ['source_label', 'source', 'แหล่งที่มา'],
            'visibility' => ['visibility', 'ขอบเขต'],
        ];

        $map = [];
        foreach ($aliases as $field => $names) {
            foreach ($header as $idx => $col) {
                if (in_array($col, $names, true)) {
                    $map[$field] = $idx;
                    break;
                }
            }
        }

        if (! isset($map['title']) || ! isset($map['answer'])) {
            return null;
        }

        $defaultSource = Str::limit($file->getClientOriginalName(), 250, '');
        $items = [];
        foreach (array_slice($rows, 1) as $row) {
            $title = trim(str_replace("\0", '', (string) ($row[$map['title']] ?? '')));
            $answer = trim(str_replace("\0", '', (string) ($row[$map['answer']] ?? '')));
            if ($title === '' || $answer === '') {
                continue;
            }
            $kindRaw = isset($map['kind']) ? mb_strtolower(trim((string) ($row[$map['kind']] ?? ''))) : 'faq';
            $kind = in_array($kindRaw, ['faq', 'announcement', 'news', 'article'], true) ? $kindRaw : 'faq';
            $visRaw = isset($map['visibility']) ? mb_strtolower(trim((string) ($row[$map['visibility']] ?? ''))) : 'internal';
            $visibility = in_array($visRaw, ['public', 'internal'], true) ? $visRaw : 'internal';

            $items[] = [
                'kind' => $kind,
                'title' => Str::limit($title, 255, ''),
                'question' => isset($map['question']) && trim((string) ($row[$map['question']] ?? '')) !== ''
                    ? Str::limit(trim((string) $row[$map['question']]), 5000, '')
                    : null,
                'answer' => Str::limit($answer, 50000, ''),
                'source_label' => isset($map['source_label']) && trim((string) ($row[$map['source_label']] ?? '')) !== ''
                    ? Str::limit(trim((string) $row[$map['source_label']]), 255, '')
                    : $defaultSource,
                'category' => isset($map['category']) && trim((string) ($row[$map['category']] ?? '')) !== ''
                    ? Str::limit(trim((string) $row[$map['category']]), 100, '')
                    : null,
                'tags' => isset($map['tags']) && trim((string) ($row[$map['tags']] ?? '')) !== ''
                    ? Str::limit(trim((string) $row[$map['tags']]), 255, '')
                    : null,
                'visibility' => $visibility,
            ];
        }

        if (empty($items)) {
            throw ValidationException::withMessages(['files' => 'ไม่พบแถวข้อมูลที่มีทั้งหัวข้อ (title) และคำตอบ (answer) ในไฟล์ที่นำเข้า']);
        }

        return $items;
    }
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
