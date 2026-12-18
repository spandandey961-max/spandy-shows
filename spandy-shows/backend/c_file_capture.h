/* Included only by the trusted C capture helper. Never flush user streams to
   manufacture a preview. Cursor and operation results come from real stdio. */
struct SpandyStream { uintptr_t handle; char name[128]; char mode[16]; long cursor; int open; int line; char operation[24]; };
struct SpandyStream spandy_streams[16];
unsigned spandy_stream_count;

static struct SpandyStream *spandy_stream(FILE *fp) {
    for(unsigned i=0;i<spandy_stream_count;++i)
        if(spandy_streams[i].handle==(uintptr_t)fp) return &spandy_streams[i];
    return NULL;
}
static void spandy_file_op(FILE *fp,int line,const char *operation) {
    struct SpandyStream *slot=spandy_stream(fp);
    if(!slot || !slot->open)return;
    int prior=errno;
    slot->cursor=ftell(fp); slot->line=line;
    snprintf(slot->operation,sizeof slot->operation,"%s",operation);
    errno=prior;
}
FILE *spandy_fopen(int line,const char *name,const char *mode) {
    FILE *fp=fopen(name,mode);
    int prior=errno;
    if(fp){
        struct SpandyStream *slot=spandy_stream(fp);
        if(!slot && spandy_stream_count<16)slot=&spandy_streams[spandy_stream_count++];
        if(!slot)for(unsigned i=0;i<spandy_stream_count;++i)
            if(!spandy_streams[i].open){slot=&spandy_streams[i];break;}
        if(slot){
            slot->handle=(uintptr_t)fp;slot->open=1;
            snprintf(slot->name,sizeof slot->name,"%s",name);
            snprintf(slot->mode,sizeof slot->mode,"%s",mode);
            spandy_file_op(fp,line,"fopen");
        }
    }
    errno=prior;return fp;
}
int spandy_fclose(int line,FILE *fp) {
    struct SpandyStream *slot=spandy_stream(fp);
    spandy_file_op(fp,line,"fclose");
    int result=fclose(fp);
    if(slot)slot->open=0;
    return result;
}
int spandy_fprintf(int line,FILE *fp,const char *format,...) {
    va_list args;va_start(args,format);
    int result=vfprintf(fp,format,args);va_end(args);
    spandy_file_op(fp,line,"fprintf");return result;
}
int spandy_fputs(int line,const char *text,FILE *fp) {
    int result=fputs(text,fp);spandy_file_op(fp,line,"fputs");return result;
}
int spandy_fputc(int line,int character,FILE *fp) {
    int result=fputc(character,fp);spandy_file_op(fp,line,"fputc");return result;
}
size_t spandy_fwrite(int line,const void *data,size_t size,size_t count,FILE *fp) {
    size_t result=fwrite(data,size,count,fp);spandy_file_op(fp,line,"fwrite");return result;
}
int spandy_fseek(int line,FILE *fp,long offset,int origin) {
    int result=fseek(fp,offset,origin);spandy_file_op(fp,line,"fseek");return result;
}
void spandy_rewind(int line,FILE *fp) { rewind(fp);spandy_file_op(fp,line,"rewind"); }
int spandy_fflush(int line,FILE *fp) {
    int result=fflush(fp);
    if(fp)spandy_file_op(fp,line,"fflush");
    return result;
}
